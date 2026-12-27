import { createHash } from "node:crypto";

export const repo = "lei-ctyh/MacroHardTodo";
export const site = "https://lei-ctyh.github.io/MacroHardTodo/";
export const github = "https://github.com/" + repo;
export const manifest = "beta-builds.json";
export const channels = ["source", "beta"];
export const digest = data => createHash("sha256").update(data).digest("hex");
export const json = data => JSON.stringify(data, null, 2) + "\n";
export const maxBytes = 100 * 1024 * 1024;
export const ipaName = "MacroHardTodo.ipa";
export const buildPath = version => "builds/" + version + "/" + ipaName;

// To withdraw a bad build, add its exact short version here and rebuild Pages.
export const withdrawn = new Set([]);

export function requireValid(condition, reason) {
  if (!condition) throw new Error(reason);
}

// Only support the two public release formats and our dedicated CI suffix.
// Keep this dependency-free: the version job runs before npm ci on macOS.
export function parse(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+)(?:\.ci\.(\d+)\.(\d+))?)?$/.exec(version);
  if (!match || match.slice(1).some(n => n && (!Number.isSafeInteger(+n) || String(+n) !== n))) return null;
  const [, major, minor, patch, beta, run, attempt] = match;
  return { base: [major, minor, patch].join("."), beta, run, attempt,
    order: [+major, +minor, +patch, beta === undefined ? Infinity : +beta, +(run ?? 0), +(attempt ?? 0)] };
}

export function newest(a, b) {
  const left = parse(a.version).order;
  const right = parse(b.version).order;
  for (const [i, n] of left.entries()) if (n !== right[i]) return right[i] - n;
  return 0;
}

export function releasesByChannel(releases) {
  const groups = { source: [], beta: [] };
  const seen = new Set();
  for (const release of releases) {
    const tag = release.tag_name;
    if (release.draft !== false || !tag?.startsWith("v") || seen.has(tag)) continue;
    const version = tag.slice(1);
    const parsed = parse(version);
    if (!parsed || parsed.run || withdrawn.has(version) || release.prerelease !== Boolean(parsed.beta)) continue;
    seen.add(tag);
    groups[parsed.beta ? "beta" : "source"].push({ ...release, version });
  }
  for (const group of Object.values(groups)) group.sort(newest);
  requireValid(groups.source.length, "No public stable release");
  return groups;
}

export function nextVersion(current, groups, run, attempt) {
  const parsed = parse(current);
  const stable = groups.source[0].version;
  requireValid(parsed && !parsed.run && newest({version: current}, {version: stable}) <= 0,
    "master must be at or ahead of the current stable release");
  let base = parsed.base;
  if (current === stable) base = base.replace(/\d+$/, n => String(Number(n) + 1));
  const latest = groups.beta[0]?.version;
  requireValid(!latest || newest({version: base}, {version: latest}) < 0, "Newer Beta line already published");
  const n = Math.max(Number(parsed.beta ?? 0), latest && parse(latest).base === base ? +parse(latest).beta : 0);
  const version = base + "-beta." + n + ".ci." + run + "." + attempt;
  requireValid(parse(version)?.run && +run > 0 && +attempt > 0 && !withdrawn.has(version), "Invalid CI version");
  return version;
}

export function checkBuild(build) {
  const parsed = parse(build.version);
  requireValid(parsed?.run && parsed.run === build.run && parsed.attempt === build.attempt &&
    +build.run > 0 && +build.attempt > 0 && /^[1-9]\d*$/.test(build.runId) &&
    /^[a-f0-9]{40}$/.test(build.commit) && /^[a-f0-9]{64}$/.test(build.sha256) &&
    Number.isInteger(build.size) && build.size > 0 && build.size <= maxBytes &&
    Number.isFinite(Date.parse(build.date)), "Invalid public Beta manifest entry");
  return build;
}

export function retainBuilds(previous, candidate) {
  requireValid(Array.isArray(previous) && previous.length <= 2, "Invalid Beta history");
  const builds = previous.map(checkBuild).sort(newest);
  if (candidate) {
    checkBuild(candidate);
    for (const old of builds) {
      requireValid(newest(candidate, old) < 0 && (+candidate.run > +old.run ||
        (candidate.runId === old.runId && +candidate.attempt > +old.attempt)), "Refusing stale or duplicate Beta");
    }
    builds.unshift(candidate);
  }
  return builds.filter(item => !withdrawn.has(item.version)).slice(0, 2);
}

export function releaseAssets(release) {
  function asset(name) {
    const matches = release.assets.filter(a => a.name === name);
    const [file] = matches;
    const url = github + "/releases/download/" + release.tag_name + "/" + name;
    requireValid(matches.length === 1 && file.state === "uploaded" &&
      Number.isInteger(file.size) && file.size > 0 && file.size <= maxBytes &&
      file.browser_download_url === url, release.tag_name + ": invalid asset " + name);
    return file;
  }
  return { ipa: asset("MacroHard-Todo_" + release.version + "_ios_unsigned.ipa"), sums: asset("SHA256SUMS.txt") };
}

export function checkBytes(file, bytes, sha256) {
  requireValid(bytes.length === file.size && digest(bytes) === sha256 &&
    (!file.digest || file.digest === "sha256:" + sha256), "Size or SHA-256 mismatch for " + (file.name ?? file.version));
}

export function checksum(text, name) {
  const lines = text.split(/\r?\n/).map(s => s.trim().split(/\s+\*?/)).filter(parts => parts[1] === name);
  requireValid(lines.length === 1 && lines[0].length === 2 && /^[a-fA-F0-9]{64}$/.test(lines[0][0]),
    "Missing or duplicate SHA256SUMS.txt entry for " + name);
  return lines[0][0].toLowerCase();
}

export function makeSource(channel, items) {
  const beta = channel === "beta";
  const name = "MacroHard Todo" + (beta ? " Beta" : "");
  const iconURL = site + "assets/logo.png";
  const source = { name, identifier: "com.macrohardtodo." + channel, sourceURL: site + "ios/" + channel + ".json",
    website: site + (beta ? "?channel=beta" : "") + "#ios-install", iconURL, apps: [] };
  if (!items.length && beta) return source;
  requireValid(items.length && channels.includes(channel), "Invalid source");
  const sorted = [...items].sort(newest);
  const {bundleIdentifier, appPermissions} = sorted[0].info;
  const versions = sorted.map((item, index) => {
    const {version, date, size, downloadURL, localizedDescription, info, sha256} = item;
    requireValid(Boolean(parse(version).beta) === beta && info.version === version &&
      info.bundleIdentifier === bundleIdentifier && sorted[index - 1]?.version !== version &&
      Number.isFinite(Date.parse(date)), "Invalid or duplicate source entry " + version);
    // Classic unsigned apps use the short version. Do not supply notarization keys.
    return { version, date, downloadURL, size, minOSVersion: info.minOSVersion, localizedDescription, sha256 };
  });
  source.apps.push({ name, bundleIdentifier, developerName: "lei-ctyh", iconURL,
    localizedDescription: "跨平台任务管理与提醒 / Cross-platform tasks and reminders" +
      (beta ? "\n公开测试版，请先备份。 / Public Beta. Back up before updating." : ""),
    appPermissions, versions });
  return source;
}
