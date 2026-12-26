import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  compareVersions as compareVerifierVersions,
  inspectMachOBuffer,
  unpackMachOVersion,
  verifyIosAppBundle,
} from "../apps/mobile/scripts/verify-ios-min-version.mjs";

function packVersion(major: number, minor: number, patch = 0): number {
  return ((major & 0xffff) << 16) | ((minor & 0xff) << 8) | (patch & 0xff);
}

function buildMachO64WithBuildVersion({
  platform = 2,
  minos = packVersion(16, 4, 0),
  sdk = packVersion(18, 0, 0),
  useLegacyMinIphoneOs = false,
}: {
  platform?: number;
  minos?: number;
  sdk?: number;
  useLegacyMinIphoneOs?: boolean;
} = {}): Buffer {
  const cmdSize = useLegacyMinIphoneOs ? 16 : 24;
  const buf = Buffer.alloc(32 + cmdSize);
  buf.writeUInt32LE(0xfeedfacf, 0); // MH_MAGIC_64 (LE)
  buf.writeUInt32LE(0x0100000c, 4); // CPU_TYPE_ARM64
  buf.writeUInt32LE(0, 8);
  buf.writeUInt32LE(2, 12); // MH_EXECUTE
  buf.writeUInt32LE(1, 16); // ncmds = 1
  buf.writeUInt32LE(cmdSize, 20); // sizeofcmds
  buf.writeUInt32LE(0, 24);
  buf.writeUInt32LE(0, 28);

  if (useLegacyMinIphoneOs) {
    buf.writeUInt32LE(0x25, 32); // LC_VERSION_MIN_IPHONEOS
    buf.writeUInt32LE(cmdSize, 36);
    buf.writeUInt32LE(minos, 40);
    buf.writeUInt32LE(sdk, 44);
  } else {
    buf.writeUInt32LE(0x32, 32); // LC_BUILD_VERSION
    buf.writeUInt32LE(cmdSize, 36);
    buf.writeUInt32LE(platform, 40);
    buf.writeUInt32LE(minos, 44);
    buf.writeUInt32LE(sdk, 48);
    buf.writeUInt32LE(0, 52); // ntools
  }
  return buf;
}

function buildFatMachO(slices: Buffer[]): Buffer {
  const headerSize = 8 + slices.length * 20;
  let totalSize = headerSize;
  const offsets: number[] = [];
  for (const slice of slices) {
    offsets.push(totalSize);
    totalSize += slice.length;
  }
  const out = Buffer.alloc(totalSize);
  out.writeUInt32BE(0xcafebabe, 0); // FAT_MAGIC
  out.writeUInt32BE(slices.length, 4);
  slices.forEach((slice, idx) => {
    const entry = 8 + idx * 20;
    out.writeUInt32BE(0x0100000c, entry);
    out.writeUInt32BE(0, entry + 4);
    out.writeUInt32BE(offsets[idx], entry + 8);
    out.writeUInt32BE(slice.length, entry + 12);
    out.writeUInt32BE(14, entry + 16);
    slice.copy(out, offsets[idx]);
  });
  return out;
}

function buildXmlInfoPlist(minimumOsVersion: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>MacroHardTodo</string>
  <key>MinimumOSVersion</key>
  <string>${minimumOsVersion}</string>
</dict>
</plist>
`;
}

describe("verify-ios-min-version", () => {
  const tempDirs: string[] = [];

  function makeTempDir(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mht-ios-min-ver-"));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir && fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it("unpacks Mach-O packed X.Y.Z versions and inspects 64-bit and fat binaries", () => {
    expect(unpackMachOVersion(packVersion(16, 4, 0))).toBe("16.4.0");
    expect(unpackMachOVersion(packVersion(15, 1, 3))).toBe("15.1.3");
    expect(compareVerifierVersions("16.4.0", "16.4")).toBe(0);

    const single = inspectMachOBuffer(
      buildMachO64WithBuildVersion({ minos: packVersion(16, 4, 0) }),
    );
    expect(single?.records).toHaveLength(1);
    expect(single?.records[0]?.minos).toBe("16.4.0");

    const fat = inspectMachOBuffer(
      buildFatMachO([
        buildMachO64WithBuildVersion({ minos: packVersion(15, 1, 0) }),
        buildMachO64WithBuildVersion({ minos: packVersion(16, 4, 0) }),
      ]),
    );
    expect(fat?.records.map((r: { minos: string }) => r.minos)).toEqual(["15.1.0", "16.4.0"]);

    // Non-Mach-O Java .class-like header (0xcafebabe followed by class version 61 > 16) is ignored.
    const fakeJavaClass = Buffer.alloc(32);
    fakeJavaClass.writeUInt32BE(0xcafebabe, 0);
    fakeJavaClass.writeUInt32BE(61, 4);
    expect(inspectMachOBuffer(fakeJavaClass)).toBeNull();
  });

  it("passes when Info.plist and all main + embedded framework Mach-O binaries are <= 16.4", () => {
    const payloadDir = path.join(makeTempDir(), "Payload");
    const appDir = path.join(payloadDir, "MacroHardTodo.app");
    const reactFwDir = path.join(appDir, "Frameworks", "React.framework");
    const jsiFwDir = path.join(appDir, "Frameworks", "ExpoModulesJSI.framework");
    fs.mkdirSync(reactFwDir, { recursive: true });
    fs.mkdirSync(jsiFwDir, { recursive: true });

    fs.writeFileSync(path.join(appDir, "Info.plist"), buildXmlInfoPlist("16.4"), "utf8");
    fs.writeFileSync(
      path.join(appDir, "MacroHardTodo"),
      buildMachO64WithBuildVersion({ minos: packVersion(16, 4, 0) }),
    );
    fs.writeFileSync(
      path.join(reactFwDir, "React"),
      buildMachO64WithBuildVersion({ minos: packVersion(15, 1, 0), useLegacyMinIphoneOs: true }),
    );
    fs.writeFileSync(
      path.join(jsiFwDir, "ExpoModulesJSI"),
      buildFatMachO([buildMachO64WithBuildVersion({ minos: packVersion(16, 4, 0) })]),
    );
    fs.writeFileSync(path.join(appDir, "icon.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]));

    const result = verifyIosAppBundle(payloadDir);
    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.binaries).toHaveLength(3);
  });

  it("fails and names the offending framework when an embedded binary has minos=16.5.0", () => {
    const payloadDir = path.join(makeTempDir(), "Payload");
    const appDir = path.join(payloadDir, "MacroHardTodo.app");
    const badFwDir = path.join(appDir, "Frameworks", "ExpoModulesCore.framework");
    fs.mkdirSync(badFwDir, { recursive: true });

    fs.writeFileSync(path.join(appDir, "Info.plist"), buildXmlInfoPlist("16.4"), "utf8");
    fs.writeFileSync(
      path.join(appDir, "MacroHardTodo"),
      buildMachO64WithBuildVersion({ minos: packVersion(16, 4, 0) }),
    );
    fs.writeFileSync(
      path.join(badFwDir, "ExpoModulesCore"),
      buildMachO64WithBuildVersion({ minos: packVersion(16, 5, 0) }),
    );

    const result = verifyIosAppBundle(payloadDir, { maxIos: "16.4" });
    expect(result.ok).toBe(false);
    expect(result.violations).toEqual([
      "Frameworks/ExpoModulesCore.framework/ExpoModulesCore: Mach-O LC_BUILD_VERSION minos=16.5.0 exceeds max allowed iOS 16.4",
    ]);
  });

  it("fails when Info.plist MinimumOSVersion exceeds 16.4 or when no Mach-O binaries exist", () => {
    const appDir = path.join(makeTempDir(), "MacroHardTodo.app");
    fs.mkdirSync(appDir, { recursive: true });
    fs.writeFileSync(path.join(appDir, "Info.plist"), buildXmlInfoPlist("16.5"), "utf8");

    const result = verifyIosAppBundle(appDir, { maxIos: "16.4" });
    expect(result.ok).toBe(false);
    expect(result.violations).toContain(
      "Info.plist MinimumOSVersion is 16.5, exceeding max allowed iOS 16.4",
    );
    expect(result.violations.some((v: string) => v.includes("No Mach-O binaries"))).toBe(true);
  });
});

describe("repository iOS 16.4 build wiring contracts", () => {
  const repoRoot = path.resolve(import.meta.dirname, "..");

  it("targets iOS 16.4 without overriding Expo dependency minimums", () => {
    const appConfig = fs.readFileSync(
      path.join(repoRoot, "apps", "mobile", "app.config.ts"),
      "utf8",
    );
    expect(appConfig).toContain('deploymentTarget: "16.4"');
    expect(appConfig).not.toContain("withIosDeploymentTargetCompat");
  });

  it("enforces verify-ios-min-version.mjs --max-ios 16.4 in all three iOS CI workflows", () => {
    for (const wf of ["mobile-build.yml", "mobile-release.yml", "release.yml"]) {
      const content = fs.readFileSync(path.join(repoRoot, ".github", "workflows", wf), "utf8");
      expect(content).toContain("node ../scripts/verify-ios-min-version.mjs Payload --max-ios 16.4");
    }
  });
});
