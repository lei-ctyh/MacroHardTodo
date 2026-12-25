import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MH_MAGIC = 0xfeedface;
const MH_MAGIC_64 = 0xfeedfacf;
const FAT_MAGIC = 0xcafebabe;
const FAT_MAGIC_64 = 0xcafebabf;

const LC_VERSION_MIN_IPHONEOS = 0x25;
const LC_BUILD_VERSION = 0x32;

const PLATFORM_IOS = 2;
const PLATFORM_IOSSIMULATOR = 7;

export function parseVersionParts(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") {
    return null;
  }
  const cleaned = String(raw).trim();
  if (!/^\d+(?:\.\d+)*$/.test(cleaned)) {
    return null;
  }
  return cleaned.split(".").map((n) => Number.parseInt(n, 10));
}

export function compareVersions(a, b) {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  if (!pa || !pb) {
    throw new Error(`Cannot compare versions "${a}" and "${b}"`);
  }
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) {
      return va > vb ? 1 : -1;
    }
  }
  return 0;
}

export function unpackMachOVersion(packed) {
  const major = (packed >>> 16) & 0xffff;
  const minor = (packed >>> 8) & 0xff;
  const patch = packed & 0xff;
  return `${major}.${minor}.${patch}`;
}

export function resolveAppBundleDir(inputPath) {
  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
    throw new Error(`Target directory does not exist: ${resolved}`);
  }
  if (resolved.endsWith(".app")) {
    return resolved;
  }
  const apps = fs
    .readdirSync(resolved, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.endsWith(".app"))
    .map((entry) => path.join(resolved, entry.name));

  if (apps.length === 0) {
    throw new Error(`No *.app bundle found inside ${resolved}`);
  }
  if (apps.length > 1) {
    throw new Error(
      `Multiple *.app bundles found inside ${resolved}: ${apps.map((a) => path.basename(a)).join(", ")}`,
    );
  }
  return apps[0];
}

export function parseInfoPlistMinimumOs(plistPath) {
  if (!fs.existsSync(plistPath)) {
    throw new Error(`Missing Info.plist at ${plistPath}`);
  }
  const raw = fs.readFileSync(plistPath);
  if (raw.length >= 8 && raw.subarray(0, 8).toString("ascii") === "bplist00") {
    const jsonText = execFileSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", plistPath], {
      encoding: "utf8",
    });
    const parsed = JSON.parse(jsonText);
    return typeof parsed.MinimumOSVersion === "string" ? parsed.MinimumOSVersion.trim() : "";
  }

  const text = raw.toString("utf8").trim();
  if (text.startsWith("{")) {
    const parsed = JSON.parse(text);
    return typeof parsed.MinimumOSVersion === "string" ? parsed.MinimumOSVersion.trim() : "";
  }

  const xmlMatch = /<key>\s*MinimumOSVersion\s*<\/key>\s*<string>\s*([^<\s]+)\s*<\/string>/.exec(
    text,
  );
  return xmlMatch ? xmlMatch[1].trim() : "";
}

function detectSingleArchMachO(buf) {
  if (buf.length < 28) {
    return null;
  }
  const leMagic = buf.readUInt32LE(0);
  if (leMagic === MH_MAGIC_64 && buf.length >= 32) {
    return { is64: true, le: true };
  }
  if (leMagic === MH_MAGIC) {
    return { is64: false, le: true };
  }
  const beMagic = buf.readUInt32BE(0);
  if (beMagic === MH_MAGIC_64 && buf.length >= 32) {
    return { is64: true, le: false };
  }
  if (beMagic === MH_MAGIC) {
    return { is64: false, le: false };
  }
  return null;
}

function parseSingleMachOSlice(slice) {
  const header = detectSingleArchMachO(slice);
  if (!header) {
    return null;
  }
  const readU32 = (offset) => (header.le ? slice.readUInt32LE(offset) : slice.readUInt32BE(offset));
  const headerSize = header.is64 ? 32 : 28;
  const cputype = readU32(4);
  const ncmds = readU32(16);
  const sizeofcmds = readU32(20);
  if (headerSize + sizeofcmds > slice.length) {
    throw new Error("Truncated Mach-O load commands");
  }

  const versionRecords = [];
  let offset = headerSize;
  for (let i = 0; i < ncmds; i += 1) {
    if (offset + 8 > slice.length) {
      break;
    }
    const cmd = readU32(offset);
    const cmdsize = readU32(offset + 4);
    if (cmdsize < 8 || offset + cmdsize > slice.length) {
      break;
    }
    if (cmd === LC_BUILD_VERSION && cmdsize >= 24) {
      const platform = readU32(offset + 8);
      const minos = unpackMachOVersion(readU32(offset + 12));
      const sdk = unpackMachOVersion(readU32(offset + 16));
      versionRecords.push({
        kind: "LC_BUILD_VERSION",
        cputype,
        platform,
        minos,
        sdk,
      });
    } else if (cmd === LC_VERSION_MIN_IPHONEOS && cmdsize >= 16) {
      const minos = unpackMachOVersion(readU32(offset + 8));
      const sdk = unpackMachOVersion(readU32(offset + 12));
      versionRecords.push({
        kind: "LC_VERSION_MIN_IPHONEOS",
        cputype,
        platform: PLATFORM_IOS,
        minos,
        sdk,
      });
    }
    offset += cmdsize;
  }

  return { isMachO: true, records: versionRecords };
}

export function inspectMachOBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) {
    return null;
  }

  const single = parseSingleMachOSlice(buf);
  if (single) {
    return single;
  }

  const beMagic = buf.readUInt32BE(0);
  if (beMagic !== FAT_MAGIC && beMagic !== FAT_MAGIC_64) {
    return null;
  }

  const isFat64 = beMagic === FAT_MAGIC_64;
  const nfatArch = buf.readUInt32BE(4);
  const archEntrySize = isFat64 ? 32 : 20;
  // Distinguish real Apple fat universal binaries from unrelated 0xcafebabe files (e.g. Java .class).
  if (nfatArch < 1 || nfatArch > 16 || 8 + nfatArch * archEntrySize > buf.length) {
    return null;
  }

  const allRecords = [];
  for (let i = 0; i < nfatArch; i += 1) {
    const entryOffset = 8 + i * archEntrySize;
    const sliceOffset = isFat64
      ? Number(buf.readBigUInt64BE(entryOffset + 8))
      : buf.readUInt32BE(entryOffset + 8);
    const sliceSize = isFat64
      ? Number(buf.readBigUInt64BE(entryOffset + 16))
      : buf.readUInt32BE(entryOffset + 12);
    if (sliceOffset + sliceSize > buf.length || sliceSize < 28) {
      return null;
    }
    const parsedSlice = parseSingleMachOSlice(buf.subarray(sliceOffset, sliceOffset + sliceSize));
    if (!parsedSlice) {
      return null;
    }
    allRecords.push(...parsedSlice.records);
  }

  return { isMachO: true, records: allRecords };
}

function hasPotentialMachOMagic(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const probe = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, probe, 0, 8, 0);
    if (bytesRead < 8) {
      return false;
    }
    const le = probe.readUInt32LE(0);
    if (le === MH_MAGIC_64 || le === MH_MAGIC) {
      return true;
    }
    const be = probe.readUInt32BE(0);
    return (
      be === MH_MAGIC_64 ||
      be === MH_MAGIC ||
      be === FAT_MAGIC ||
      be === FAT_MAGIC_64
    );
  } finally {
    fs.closeSync(fd);
  }
}

function walkAppFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "_CodeSignature" || entry.name.endsWith(".dSYM")) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      continue;
    }
    if (entry.isDirectory()) {
      walkAppFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

export function verifyIosAppBundle(inputPath, { maxIos = "16.2" } = {}) {
  const appDir = resolveAppBundleDir(inputPath);
  const infoPlistPath = path.join(appDir, "Info.plist");
  const minimumOsVersion = parseInfoPlistMinimumOs(infoPlistPath);
  const violations = [];

  if (!minimumOsVersion) {
    violations.push(`Info.plist is missing MinimumOSVersion (${infoPlistPath})`);
  } else if (compareVersions(minimumOsVersion, maxIos) > 0) {
    violations.push(
      `Info.plist MinimumOSVersion is ${minimumOsVersion}, exceeding max allowed iOS ${maxIos}`,
    );
  }

  const binaries = [];
  for (const filePath of walkAppFiles(appDir)) {
    if (!hasPotentialMachOMagic(filePath)) {
      continue;
    }
    const inspected = inspectMachOBuffer(fs.readFileSync(filePath));
    if (!inspected) {
      continue;
    }
    const relPath = path.relative(appDir, filePath).replace(/\\/g, "/");
    const iosRecords = inspected.records.filter(
      (r) => r.platform === PLATFORM_IOS || r.platform === PLATFORM_IOSSIMULATOR,
    );
    binaries.push({
      path: relPath,
      records: iosRecords,
    });

    if (iosRecords.length === 0) {
      violations.push(`${relPath}: Mach-O binary has no iOS LC_BUILD_VERSION / LC_VERSION_MIN_IPHONEOS`);
      continue;
    }

    for (const record of iosRecords) {
      if (compareVersions(record.minos, maxIos) > 0) {
        violations.push(
          `${relPath}: Mach-O ${record.kind} minos=${record.minos} exceeds max allowed iOS ${maxIos}`,
        );
      }
    }
  }

  if (binaries.length === 0) {
    violations.push(`No Mach-O binaries were found inside ${appDir}`);
  }

  return {
    ok: violations.length === 0,
    appDir,
    maxIos,
    minimumOsVersion,
    binaries,
    violations,
  };
}

function parseCliArgs(argv) {
  let targetPath = null;
  let maxIos = "16.2";
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--max-ios") {
      maxIos = argv[i + 1] ?? "";
      i += 1;
    } else if (!arg.startsWith("-") && !targetPath) {
      targetPath = arg;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  if (!targetPath) {
    throw new Error(
      "Usage: node verify-ios-min-version.mjs <Payload-or-App.app> [--max-ios 16.2]",
    );
  }
  return { targetPath, maxIos };
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const { targetPath, maxIos } = parseCliArgs(process.argv.slice(2));
  const result = verifyIosAppBundle(targetPath, { maxIos });
  console.log(
    `[verify-ios-min-version] Bundle: ${path.basename(result.appDir)} | Info.plist MinimumOSVersion=${result.minimumOsVersion || "(missing)"} | Max allowed=${result.maxIos}`,
  );
  for (const bin of result.binaries) {
    const versions = bin.records.map((r) => r.minos).join(", ") || "(none)";
    console.log(`  - ${bin.path}: minos=${versions}`);
  }
  if (!result.ok) {
    console.error("[verify-ios-min-version] FAILED minimum iOS version check:");
    for (const v of result.violations) {
      console.error(`  * ${v}`);
    }
    process.exit(1);
  }
  console.log(
    `[verify-ios-min-version] PASSED (${result.binaries.length} Mach-O binary/binaries <= iOS ${result.maxIos}).`,
  );
}
