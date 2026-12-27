import { readFileSync, mkdirSync, writeFileSync, appendFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import {
  channels, manifest, site, repo, maxBytes, digest, json, buildPath, ipaName, nextVersion,
  releasesByChannel, makeSource, checkBytes, checkBuild, requireValid, retainBuilds, withdrawn,
} from "./ios-source/catalog.mjs";
import {
  getReleases, readHistory, confirmCommit, inspect, releaseItem, download,
} from "./ios-source/transport.mjs";

function runInfo(env) {
  return { commit: env.GITHUB_SHA, run: env.GITHUB_RUN_NUMBER,
    attempt: env.GITHUB_RUN_ATTEMPT, runId: env.GITHUB_RUN_ID };
}

function put(path, data) {
  mkdirSync(join(path, ".."), {recursive: true});
  writeFileSync(path, data);
}

export function pack(path, version, dir, run) {
  const bytes = readFileSync(path);
  requireValid(bytes.length <= maxBytes, "IPA too large");
  inspect(bytes, version);
  const build = checkBuild({ ...run, version, date: new Date().toISOString(), size: bytes.length, sha256: digest(bytes) });
  put(join(dir, ipaName), bytes);
  put(join(dir, "build.json"), json(build));
}

export function candidateFrom(dir, expected, run) {
  const build = checkBuild(JSON.parse(readFileSync(join(dir, "build.json"))));
  requireValid(build.version === expected && Object.entries(run).every(([key,value]) => build[key] === value),
    "Candidate does not match the workflow run or latest release line");
  return build;
}

// Reconstruct all entries from verified packages. Never carry a broken or withdrawn link forward.
export async function assemble({dir, groups, history, runId, candidate, candidateDir,
  read = download, loadRelease = releaseItem}) {
  requireValid(!existsSync(dir) || !readdirSync(dir).length, "Choose a new, empty output directory");
  const builds = retainBuilds(history.builds, candidate);
  const files = new Map();
  const hashes = {};
  for (const channel of channels) {
    const name = channel + ".json";
    const old = history[name] ?? [];
    const items = [];
    for (const release of groups[channel]) {
      if (items.length === 2) break;
      try {
        const item = await loadRelease(release);
        const previous = old.find(v => v.version === item.version);
        requireValid(!previous || previous.sha256 === item.sha256, "Previously published bytes have changed");
        items.push(item);
      } catch (error) {
        // A newly published Release may still be waiting for a checksum or
        // upload. Only fall back to releases already present and reverified.
        if (!items.length && old.length && !old.some(v => v.version === release.version)) {
          console.warn("::warning::" + release.tag_name + " excluded: " + error.message);
          continue;
        }
        throw new Error(release.tag_name + ": " + error.message);
      }
    }
    if (channel === "beta") {
      for (const build of builds) {
        const path = buildPath(build.version);
        const downloadURL = site + "ios/" + path;
        const bytes = build === candidate ? readFileSync(join(candidateDir, ipaName)) : await read(downloadURL);
        checkBytes(build, bytes, build.sha256);
        files.set(path, bytes);
        items.push({ ...build, downloadURL, info: inspect(bytes, build.version),
          localizedDescription: "公开测试 / Public Beta · " + build.commit.slice(0,8) });
      }
    }
    const source = makeSource(channel, items);
    const latest = source.apps[0]?.versions[0];
    const published = old.find(v => !v.version.includes(".ci.") && !withdrawn.has(v.version));
    if (published) {
      requireValid(groups[channel].some(v => v.version === published.version),
        "Previously published release missing. Check tags or withdraw " + published.version);
    }
    const last = old[0]?.version;
    if (last && !withdrawn.has(last)) {
      requireValid(items.some(v => v.version === last) || groups[channel].some(v => v.version === last),
        "Latest version disappeared. Check releases or explicitly withdraw " + last);
    }
    if (channel === "beta" && candidate) requireValid(latest.version === candidate.version, "A newer Beta exists");
    files.set(name, json(source));
    hashes[name] = digest(files.get(name));
  }
  files.set(manifest, json({schema: 1, deployment: runId, builds, hashes}));
  for (const [path, data] of files) put(join(dir, path), data);
  return Object.keys(hashes).some(k => hashes[k] !== history.hashes[k]);
}

export async function verify(dir, read = download) {
  const get = file => readFileSync(join(dir, file));
  const base = site + "ios/";
  const lines = ["## iOS · verified public downloads"];
  for (const name of [manifest, "source.json", "beta.json"]) {
    const local = get(name);
    const live = await read(base + name + "?check=" + Date.now(), {acceptJSON:true, limit: 1024 ** 2});
    requireValid(local.equals(live), "Pages has not served the expected " + name);
    if (name === manifest) continue;
    const source = JSON.parse(local);
    const versions = source.apps[0]?.versions ?? [];
    if (versions.length) lines.push("[" + source.name + "](" + source.website + ") · " + source.sourceURL);
    for (const v of versions) {
      const bytes = await read(v.downloadURL);
      checkBytes(v, bytes, v.sha256);
      lines.push("- [" + v.version + "](" + v.downloadURL + ") · SHA-256 " + v.sha256);
    }
  }
  const logo = await read(site + "assets/logo.png");
  requireValid(logo.subarray(0,8).toString("hex") === "89504e470d0a1a0a", "Invalid icon");
  for (const build of JSON.parse(get(manifest)).builds) lines.push("- " + build.version + " · " + build.commit);
  return lines.join("\n") + "\n";
}

async function main() {
  const {values: opts, positionals} = parseArgs({allowPositionals:true, options:{
    "output-dir": {type:"string"}, candidate:{type:"string"}, ipa:{type:"string"},
    version:{type:"string"}, scheduled:{type:"boolean"}, bootstrap:{type:"boolean"},
  }});
  const [command] = positionals;
  const dir = opts["output-dir"];
  const env = process.env;
  const run = runInfo(env);
  const ci = env.GITHUB_ACTIONS === "true";
  requireValid(!ci || env.GITHUB_REPOSITORY === repo, "Unexpected repository");
  if (command === "verify") {
    for (let attempt = 0; ; attempt++) {
      try {
        const summary = await verify(dir);
        if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
        console.log(summary);
        return;
      } catch (error) {
        if (attempt === 5) throw error;
        await delay(15000);
      }
    }
  }
  if (command === "pack") return pack(opts.ipa, opts.version, dir, run);
  requireValid(["version","generate"].includes(command), "Expected version, pack, generate or verify");
  const groups = releasesByChannel(await getReleases());
  const expected = () => nextVersion(JSON.parse(readFileSync("package.json")).version, groups, run.run, run.attempt);
  if (command === "version") return console.log(expected());
  const history = await readHistory(opts.bootstrap, ci, ci && env.GITHUB_EVENT_NAME === "push" && !opts.candidate);
  if (!history) {
    console.warn("::warning::No iOS sources yet. Keeping the existing site until manual initialization with bootstrap=true.");
    appendFileSync(env.GITHUB_OUTPUT, "pending=true\n");
    return;
  }
  const candidate = opts.candidate && candidateFrom(opts.candidate, expected(), run);
  if (candidate && ci) {
    requireValid(env.GITHUB_REF === "refs/heads/master" && env.GITHUB_EVENT_NAME === "workflow_dispatch",
      "Only a manual master run may publish a Beta");
    await confirmCommit(candidate.commit);
  }
  const changed = await assemble({dir, groups, history, candidate, candidateDir:opts.candidate, runId:run.runId ?? "1"});
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, "changed=" + changed + "\n");
  console.log(changed ? "iOS sources ready" : "iOS sources unchanged");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
