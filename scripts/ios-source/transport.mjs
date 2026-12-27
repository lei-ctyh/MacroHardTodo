import { setTimeout as delay } from "node:timers/promises";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  github, repo, site, checkBytes, releaseAssets, checksum, requireValid, maxBytes, manifest, digest,
} from "./catalog.mjs";

const api = "https://api.github.com/repos/" + repo;

// Hosted Windows release runners include Python but may not have local uv shims.
const windows = process.platform === "win32";
export const python = windows ? (process.env.GITHUB_ACTIONS === "true" ? "python" : "uv") : "python3";
export const pythonArgs = python === "uv" ? ["run", "--no-project", "python"] : [];

export async function download(url, {limit = maxBytes, optional = false, acceptJSON = false} = {}) {
  const headers = { "cache-control": "no-cache" };
  if (url.startsWith(api + "/") && process.env.GH_TOKEN) headers.authorization = "Bearer " + process.env.GH_TOKEN;
  for (let i = 0; i < 3; i++) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(60000),
        redirect: url.startsWith(github + "/releases/download/") ? "follow" : "error" });
      if (optional && response.status === 404) return null;
      requireValid(response.ok && response.url.startsWith("https:"), "HTTP " + response.status);
      if (acceptJSON) requireValid(response.headers.get("content-type")?.includes("json"), "Expected JSON");
      const chunks = [];
      let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        requireValid(size <= limit, "Unexpected response size");
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    } catch (error) {
      if (i === 2) throw new Error(new URL(url).pathname + ": " + error.message);
      await delay(1000 * (i + 1));
    }
  }
}

async function request(path) {
  return JSON.parse(await download(api + path, {limit: 16 * 1024 ** 2, acceptJSON: true}));
}

export async function getReleases() {
  const all = [];
  for (let page = 1; ; page++) {
    const releases = await request("/releases?per_page=100&page=" + page);
    requireValid(Array.isArray(releases), "Invalid release list");
    all.push(...releases);
    if (releases.length < 100) return all;
  }
}

export async function verifyHistory(runId) {
  const deployments = await request("/deployments?environment=github-pages&per_page=20");
  for (const deployment of deployments) {
    const statuses = await request("/deployments/" + deployment.id + "/statuses");
    const success = statuses.find(entry => entry.state === "success");
    if (success) {
      requireValid(success.log_url?.includes("/actions/runs/" + runId + "/"),
        "History differs from latest successful Pages deployment. Check cache and deployment logs.");
      return;
    }
  }
  throw new Error("Cannot confirm last successful Pages deployment");
}

export async function confirmCommit(commit) {
  const compare = await request("/compare/" + commit + "...master");
  requireValid(["identical","ahead"].includes(compare.status), "Candidate commit is not on master");
}

export async function readHistory(bootstrap, ci, allowPending = false) {
  const url = site + "ios/";
  const options = {limit: 1024 ** 2, optional: true, acceptJSON: true};
  const get = name => download(url + name + "?check=" + Date.now(), options);
  const bytes = await get(manifest);
  if (!bytes) {
    requireValid(bootstrap || allowPending, "No manifest. For first deployment only, run pages.yml with bootstrap=true.");
    requireValid(!await get("source.json") && !await get("beta.json"), "Refusing to reset existing sources");
    if (!bootstrap) return null;
    return {builds: [], hashes: {}};
  }
  requireValid(!bootstrap, "Already initialized. Rebuild without bootstrap.");
  const history = JSON.parse(bytes);
  requireValid(history.schema === 1 && /^[1-9]\d*$/.test(history.deployment), "Invalid deployment marker");
  if (ci) await verifyHistory(history.deployment);
  for (const name of ["source.json","beta.json"]) {
    const snapshot = await get(name);
    requireValid(snapshot && digest(snapshot) === history.hashes[name], "Stale snapshot " + name);
    history[name] = JSON.parse(snapshot).apps[0]?.versions ?? [];
  }
  return history;
}

export function inspect(bytes, version) {
  const tmp = mkdtempSync(join(tmpdir(), "inspect-ios-"));
  try {
    const path = join(tmp, "app.ipa");
    writeFileSync(path, bytes);
    const script = fileURLToPath(new URL("../inspect-ios-ipa.py", import.meta.url));
    const info = JSON.parse(execFileSync(python, [...pythonArgs, script, path], {encoding: "utf8"}));
    requireValid(info.version === version, version + ": CFBundleShortVersionString mismatch");
    return info;
  } finally {
    rmSync(tmp, {recursive: true, force: true});
  }
}

export async function releaseItem(release, read = download) {
  const {ipa, sums} = releaseAssets(release);
  const list = await read(sums.browser_download_url, {limit: 1024 ** 2});
  checkBytes(sums, list, digest(list));
  const sha256 = checksum(list.toString(), ipa.name);
  const bytes = await read(ipa.browser_download_url, {limit: ipa.size});
  checkBytes(ipa, bytes, sha256);
  const version = release.version;
  const notes = (release.body || "").split(/## (?:下载|安装|Download)/)[0].replace(/[#*]/g,"").trim().slice(0, 600);
  return {version, date: release.published_at, downloadURL: ipa.browser_download_url, size: ipa.size, sha256,
    localizedDescription: notes || github + "/releases/tag/v" + version, info: inspect(bytes, version)};
}
