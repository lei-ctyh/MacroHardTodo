import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const html = readFileSync("website/index.html", "utf8");
const script = readFileSync("website/app.js", "utf8");
const site = "https://lei-ctyh.github.io/MacroHardTodo/";
const releases = "https://github.com/lei-ctyh/MacroHardTodo/releases";
const version = "0.4.3-beta.2.ci.41.1";
const betaDownload = site + "ios/builds/" + version + "/MacroHardTodo.ipa";
const stableDownload = releases + "/download/v0.4.2/MacroHard-Todo_0.4.2_ios_unsigned.ipa";

function source(version: string, downloadURL: string) {
  return { apps: [{ bundleIdentifier: "com.macrohardtodo.app", versions: [
    { version, downloadURL, localizedDescription: "Commit 902243a1" },
  ] }] };
}

class Element {
  href = "";
  src = "";
  textContent = "";
  hidden = false;
  classList = { toggle: vi.fn() };
  click = () => {};
  constructor(readonly attrs: Record<string, string> = {}) {}
  getAttribute(key: string) { return this.attrs[key]; }
  setAttribute(key: string, value: string) { if (key === "href") this.href = value; }
  addEventListener(name: string, listener: (event: object) => void) {
    if (name === "click") this.click = () => listener({ preventDefault() {}, currentTarget: this });
  }
}

// Exercise the whole script with real iOS element IDs and controllable network ordering.
function page(search: string) {
  const elements = new Map(Array.from(html.matchAll(/id="(ios-[^"]+|primary-download)"/g),
    ([, id]) => [id, new Element()] as const));
  const get = (name: string) => elements.get("ios-" + name)!;
  const english = new Element({ "data-lang": "en" });
  const iosCard = new Element({ "data-platform": "ios" });
  iosCard.href = "#ios-install";
  const responses = new Map<string, Array<(data: unknown) => void>>();
  const writeText = vi.fn().mockResolvedValue(undefined);
  const selectAllChildren = vi.fn();
  const location = new URL(site + search);
  const listeners = new Map<string, () => void>();
  runInNewContext(script, {
    window: {
      location,
      history: { pushState: (_: null, __: string, link: string) => { location.href = new URL(link, site).href; } },
      addEventListener: (event: string, cb: () => void) => listeners.set(event, cb),
      matchMedia: () => ({ matches: true }),
      getSelection: () => ({ selectAllChildren }),
    },
    document: {
      documentElement: {},
      getElementById: (id: string) => elements.get(id),
      querySelector: () => null,
      querySelectorAll: (q: string) => q === ".lang-btn" ? [english] : q === ".dl-card[data-platform]" ? [iosCard] : [],
    },
    navigator: { userAgent: "iPhone", language: "zh-CN", clipboard: { writeText } },
    fetch: (url: string) => new Promise((resolve) => {
      const queue = responses.get(url) ?? [];
      queue.push((data) => resolve({ ok: data !== null, json: () => data }));
      responses.set(url, queue);
    }),
    requestAnimationFrame: vi.fn(),
    setTimeout: vi.fn(),
    URLSearchParams,
    AbortSignal,
  });
  async function respond(url: string, data: unknown) {
    const reply = responses.get(url)?.shift();
    if (!reply) throw new Error("Missing pending request for " + url);
    reply(data);
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
  return { get, elements, english, iosCard, respond, location, listeners, writeText, selectAllChildren };
}

it("keeps both source URLs and bilingual setup guides usable without JavaScript", () => {
  expect(html).toContain('data-platform="ios" href="#ios-install"');
  expect(html).toContain(site + "ios/source.json");
  expect(html).toContain(site + "ios/beta.json");
  for (const tool of ["sidestore", "altstore-classic"]) {
    for (const language of ["", ".zh-CN"]) expect(html).toContain("ios-sideload" + language + ".md#" + tool);
  }
});

it("defaults unknown channels to stable and ignores stale responses after switching", async () => {
  const { get, english, iosCard, elements, location, listeners, respond, writeText } = page("?channel=invalid");
  expect(get("address").textContent).toBe(site + "ios/source.json");
  get("switch").click();
  await respond("./ios/beta.json", source(version, betaDownload));
  await respond("./ios/source.json", source("0.4.2", stableDownload));
  await respond("./ios/source.json", source("0.4.2", stableDownload));
  expect(get("return").hidden).toBe(true);
  await respond("https://api.github.com/repos/lei-ctyh/MacroHardTodo/releases/latest", {
    assets: [{ name: "release_ios_unsigned.ipa", browser_download_url: stableDownload }],
  });
  english.click();
  expect(iosCard.href).toBe("#ios-install");
  expect(elements.get("primary-download")?.href).toBe("#ios-install");
  expect(get("status").textContent).toContain("902243a1");
  expect(get("switch").textContent).toBe("View stable version");
  expect(get("warning").hidden).toBe(false);
  expect(get("download").href).toBe(betaDownload);
  expect(get("qr").src).toBe("./ios-beta.svg");
  expect(get("page").href).toBe(site + "?channel=beta#ios-install");
  for (const name of ["sidestore", "altstore"]) {
    expect(get(name).href).toBe(name + "://source?url=" + encodeURIComponent(site + "ios/beta.json"));
  }
  await get("copy").click();
  expect(writeText).toHaveBeenCalledWith(site + "ios/beta.json");
  location.href = site + "#ios-install";
  listeners.get("popstate")!();
  await respond("./ios/source.json", source("0.4.2", stableDownload));
  expect(get("download").href).toBe(stableDownload);
  expect(get("warning").hidden).toBe(true);
  expect(get("qr").src).toBe("./ios-stable.svg");
});

it("suggests a return to stable only when its verified version has caught up", async () => {
  const { get, respond } = page("?channel=beta");
  await respond("./ios/beta.json", source(version, betaDownload));
  await respond("./ios/source.json", source("0.4.10", stableDownload.replaceAll("0.4.2", "0.4.10")));
  expect(get("return").hidden).toBe(false);
  expect(get("download").href).toBe(betaDownload);
});

it("does not substitute stable, remote, or stale builds when a Beta source fails", async () => {
  const { get, respond, writeText, selectAllChildren } = page("?channel=beta&url=https://example.net");
  for (const bad of [null, source(version, "https://example.net/file.ipa"), source("0.4.2", stableDownload)]) {
    await respond("./ios/beta.json", bad);
    expect(get("download").href).toBe(releases);
    expect(get("retry").hidden).toBe(false);
    get("retry").click();
  }
  await respond("./ios/beta.json", { apps: [] });
  expect(get("status").textContent).toContain("暂无");
  expect(get("actions").hidden).toBe(true);
  writeText.mockRejectedValueOnce(new Error("blocked"));
  await get("copy").click();
  expect(selectAllChildren).toHaveBeenCalledWith(get("address"));
  expect(get("address").textContent).toBe(site + "ios/beta.json");
});

// Version 4-L, mask 0. Read the byte-mode payload directly from the two SVGs.
it.each(["stable", "beta"])("decodes the %s QR code to the matching page", (channel) => {
  const svg = readFileSync("website/ios-" + channel + ".svg", "utf8");
  const matrix = Array.from({ length: 33 }, () => new Array<boolean>(33).fill(false));
  for (const [, x, y, width] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    matrix[Number(y) - 4].fill(true, Number(x) - 4, Number(x) - 4 + Number(width));
  }
  let bits = "";
  let up = true;
  for (let pair = 32; pair > 0; pair -= 2) {
    if (pair === 6) pair--;
    for (let row = 0; row < 33; row++) {
      const y = up ? 32 - row : row;
      for (const x of [pair, pair - 1]) {
        if (x === 6 || y === 6 || (y < 9 && (x < 9 || x >= 25)) || (x < 9 && y >= 25)) continue;
        if (x >= 24 && x <= 28 && y >= 24 && y <= 28) continue;
        bits += Number(matrix[y][x] !== ((x + y) % 2 === 0));
      }
    }
    up = !up;
  }
  expect(bits.slice(0, 4)).toBe("0100");
  const length = parseInt(bits.slice(4, 12), 2);
  const text = Array.from({ length }, (_, i) => String.fromCharCode(parseInt(bits.slice(12 + 8*i, 20 + 8*i), 2))).join("");
  expect(text).toBe(site + (channel === "beta" ? "?channel=beta" : "") + "#ios-install");
});
