import { afterEach, describe, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkBytes, checksum, digest, github, nextVersion, releasesByChannel, releaseAssets,
  retainBuilds, site, buildPath, manifest, ipaName,
} from "../scripts/ios-source/catalog.mjs";
import { getReleases, python, pythonArgs, readHistory, verifyHistory } from "../scripts/ios-source/transport.mjs";
import { assemble, candidateFrom, pack, verify } from "../scripts/generate-ios-source.mjs";

const release = (version: string) => ({
  tag_name: "v" + version, draft: false, prerelease: version.includes("-"),
});
const stable = release("0.4.2");
const beta = release("0.4.3-beta.2");
const groups = releasesByChannel([beta, stable]);
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const temp: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  for (const path of temp.splice(0)) rmSync(path, {recursive:true, force:true});
});
const run = (n: number) => ({
  run: String(n), attempt: "1", runId: String(n + 100), commit: "a".repeat(40),
});
const headers = { "Content-Type": "application/json" };
const response = (body: unknown) => {
  const res = new Response(JSON.stringify(body), { headers });
  return Object.defineProperty(res, "url", {value:site});
};

describe("iOS sources", () => {
  it("leaves first push pending and initializes only an empty site on explicit dispatch", async () => {
    const fetch = vi.fn().mockImplementation(() => new Response(null, {status:404}));
    vi.stubGlobal("fetch",fetch);
    await expect(readHistory(false,true,true)).resolves.toBeNull();
    await expect(readHistory(false,true)).rejects.toThrow("No manifest");
    await expect(readHistory(true,true)).resolves.toEqual({builds:[],hashes:{}});
    fetch.mockResolvedValueOnce(new Response(null,{status:404})).mockResolvedValueOnce(response({apps:[]}));
    await expect(readHistory(true,true)).rejects.toThrow("Refusing to reset");
  });

  it("filters drafts and non-Beta previews, deduplicates and sorts both channels numerically", () => {
    const split = releasesByChannel([beta, stable, beta, release("0.4.3-beta.10"), release("0.4.3-rc.1"),
      release("0.4.3-beta.4.ci.1.1"), { ...release("0.5.0"), draft:true },
      {...release("0.5.1"), prerelease:true}, {...release("0.4.3-beta.12"), prerelease:false}]);
    expect(split.source.map((r:{version:string}) => r.version)).toEqual(["0.4.2"]);
    expect(split.beta.map((r:{version:string}) => r.version)).toEqual(["0.4.3-beta.10","0.4.3-beta.2"]);
    expect(() => releasesByChannel([beta])).toThrow("stable");
    expect(nextVersion("0.4.3-beta.2", split, "41","2")).toBe("0.4.3-beta.10.ci.41.2");
    expect(nextVersion("0.4.2", releasesByChannel([stable]), "42","1")).toBe("0.4.3-beta.0.ci.42.1");
    expect(() => nextVersion("0.4.1", split, "43","1")).toThrow();
    expect(() => nextVersion("0.4.3-rc.1", split, "43","1")).toThrow();
  });

  it("handles pagination and refuses stale deployments", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(response(Array(100).fill(stable)))
      .mockResolvedValueOnce(response([beta])).mockResolvedValueOnce(response([{id:3}]))
      .mockResolvedValueOnce(response([{state:"success", log_url:github + "/actions/runs/11/job/3"}]));
    vi.stubGlobal("fetch",fetch);
    expect(await getReleases()).toHaveLength(101);
    await expect(verifyHistory("10")).rejects.toThrow("deployment");
    fetch.mockResolvedValueOnce(response({schema:1, deployment:"10", hashes:{}}))
      .mockResolvedValueOnce(response({}));
    await expect(readHistory(false,false)).rejects.toThrow("snapshot");
  });

  it("requires the canonical uploaded asset and a unique matching hash", () => {
    const name = "MacroHard-Todo_0.4.2_ios_unsigned.ipa";
    const file = (key:string) => ({name:key, state:"uploaded", size:123,
      browser_download_url:github + "/releases/download/v0.4.2/" + key});
    const asset = file(name);
    const sums = file("SHA256SUMS.txt");
    expect(releaseAssets({...groups.source[0],assets:[asset,sums]}).ipa.name).toBe(name);
    for (const bad of [[],[asset,asset],[{...asset,state:"new"}],[{...asset,size:0}],
      [{...asset,browser_download_url:"https://invalid.example/a.ipa"}]]) {
      expect(() => releaseAssets({...groups.source[0],assets:[sums,...bad]})).toThrow();
    }
    const data = Buffer.from("abc");
    const line = digest(data) + "  " + name + "\n";
    expect(checksum(line, name)).toBe(digest(data));
    expect(() => checksum(line.repeat(2), name)).toThrow();
    expect(() => checkBytes({size:3,digest:"sha256:bad"}, data,digest(data))).toThrow();
  });

  it("rechecks a previously published IPA when a new Release is incomplete and rejects replaced bytes", async () => {
    const root = mkdtempSync(join(tmpdir(), "ios-fallback-"));
    temp.push(root);
    const dir = join(root, "site");
    const old = { version: "0.4.2", sha256: digest("stable") };
    const history = { builds: [], hashes: {}, "source.json": [old] };
    const groups = releasesByChannel([release("0.4.3"), stable]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const loadRelease = async ({version}: {version: string}) => {
        if (version === "0.4.3") throw new Error("missing checksum");
        return { ...old, date: "2026-12-01T00:00:00Z", size: 6, downloadURL: github + "/" + version,
          info: { version, bundleIdentifier: "com.macrohardtodo.app", minOSVersion: "16.4",
            appPermissions: { privacy: {}, entitlements: [] } } };
      };
      await assemble({dir, groups, history, runId: "1", loadRelease});
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("missing checksum"));
      expect(read(join(dir, "source.json")).apps[0].versions[0].version).toBe("0.4.2");
      expect(read(join(dir, "beta.json")).apps).toEqual([]);
      history["source.json"] = [{ ...old, sha256: digest("different") }];
      await expect(assemble({dir: join(root, "bad"), groups, history, runId: "2", loadRelease}))
        .rejects.toThrow("bytes have changed");
    } finally {
      warn.mockRestore();
    }
  });

  it("packs, publishes twice, rebuilds without artifacts, verifies public files and rotates only the oldest Beta", async () => {
    const root = mkdtempSync(join(tmpdir(),"ios-source-"));
    temp.push(root);
    const data = Buffer.from("release");
    const loadRelease = async ({version}:{version:string}) => ({
      version, date:"2026-12-01T00:00:00Z", size:data.length, downloadURL: github + "/" + version,
      sha256:digest(data), info:{version, bundleIdentifier:"com.macrohardtodo.app", minOSVersion:"16.4",
        appPermissions:{privacy:{},entitlements:[]}},
    });
    let previous = join(root,"initial");
    await assemble({groups,dir:previous,history:{builds:[],hashes:{}},runId:"1",loadRelease});
    const stableBytes = readFileSync(join(previous,"source.json"));
    const get = async (url:string) => {
      const path = url.split("?")[0];
      if (path === site + "assets/logo.png") return Buffer.from("89504e470d0a1a0a","hex");
      if (path.startsWith(github)) return data;
      expect(path.startsWith(site+"ios/")).toBe(true);
      return readFileSync(join(previous,path.slice((site+"ios/").length)));
    };
    for (const n of [1,2,3]) {
      const version = nextVersion("0.4.3-beta.2",groups,String(n),"1");
      const candidateDir = join(root,"stage"+n);
      const ipa = join(root,"fixture.ipa");
      const args = ["tests/fixtures/ios-ipa.py",ipa,version,"valid"];
      execFileSync(python,[...pythonArgs,...args]);
      pack(ipa,version,candidateDir,run(n));
      expect(() => candidateFrom(candidateDir,version,run(n+1))).toThrow();
      const candidate = candidateFrom(candidateDir,version,run(n));
      const history = read(join(previous,manifest));
      const dir = join(root,"output"+n);
      await assemble({dir,groups,history,runId:String(n+1),candidate,candidateDir,loadRelease,read:get});
      previous = dir;
      expect(readFileSync(join(dir,"source.json"))).toEqual(stableBytes);
      expect(read(join(dir,"beta.json")).apps[0].versions[0].version).toBe(version);
      expect(readFileSync(join(dir,buildPath(version)))).toEqual(readFileSync(join(candidateDir,ipaName)));
      expect(() => retainBuilds(read(join(dir,manifest)).builds,candidate)).toThrow("stale");
      expect(await verify(dir,get)).toContain(candidate.commit);
    }
    expect(existsSync(join(previous,buildPath("0.4.3-beta.2.ci.1.1")))).toBe(false);
    const history = read(join(previous,manifest));
    expect(history.builds).toHaveLength(2);
    expect(await assemble({dir:join(root,"rebuilt"),groups,history,runId:"5",loadRelease,read:get})).toBe(false);
    const dir = join(root,"failed");
    await expect(assemble({dir,groups,history,runId:"6",loadRelease,read:async () => data})).rejects.toThrow("SHA-256");
    expect(existsSync(dir)).toBe(false);
  }, 30000);
});
