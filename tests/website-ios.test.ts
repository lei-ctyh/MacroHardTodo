import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const html = readFileSync("website/index.html", "utf8");
const dialog = html.match(/<dialog class="ios-install"[\s\S]*?<\/dialog>/)?.[0] ?? "";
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
  title = "";
  src = "";
  textContent = "";
  hidden = false;
  open = false;
  showModal() { this.open = true; }
  close() { this.open = false; }
  classList = { toggle: vi.fn() };
  click = () => {};
  constructor(readonly attrs: Record<string, string> = {}) {}
  getAttribute(key: string) { return this.attrs[key]; }
  setAttribute(key: string, value: string) {
    this.attrs[key] = value;
    if (key === "href") this.href = value;
  }
  addEventListener(name: string, listener: (event: object) => void) {
    if (name === "click") this.click = () => listener({ preventDefault() {}, currentTarget: this });
  }
}

// Exercise the whole script with real iOS element IDs and controllable network ordering.
function page(search: string, userAgent = "iPhone") {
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
  let previous = location.href;
  const history = {
    state: null as object | null,
    pushState(state: object, _: string, link: string) {
      previous = location.href;
      this.replaceState(state, "", link);
    },
    replaceState(state: object | null, _: string, link: string) {
      this.state = state;
      location.href = new URL(link, location.href).href;
    },
    back() {
      this.replaceState(null, "", previous);
      listeners.get("popstate")!();
    },
  };
  runInNewContext(script, {
    window: {
      location,
      history,
      addEventListener: (event: string, cb: () => void) => listeners.set(event, cb),
      matchMedia: () => ({ matches: true }),
      getSelection: () => ({ selectAllChildren }),
    },
    document: {
      documentElement: {},
      getElementById: (id: string) => elements.get(id),
      querySelector: () => null,
      querySelectorAll: (q: string) => {
        if (q === ".lang-btn") return [english];
        if (q === ".dl-card[data-platform]") return [iosCard];
        if (q === 'a[href="#ios-install"]') return [iosCard, elements.get("primary-download")!];
        return [];
      },
    },
    navigator: { userAgent, language: "zh-CN", clipboard: { writeText } },
    fetch: (url: string) => new Promise((resolve) => {
      const queue = responses.get(url) ?? [];
      queue.push((data) => resolve({ ok: data !== null, json: () => data }));
      responses.set(url, queue);
    }),
    requestAnimationFrame: vi.fn(),
    setTimeout: vi.fn(),
    URL, URLSearchParams,
    AbortSignal,
  });
  async function respond(url: string, data: unknown) {
    const reply = responses.get(url)?.shift();
    if (!reply) throw new Error("Missing pending request for " + url);
    reply(data);
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
  return { get, elements, english, iosCard, respond, location, listeners, writeText, selectAllChildren, responses };
}

it("keeps both source URLs and bilingual setup guides usable without JavaScript", () => {
  expect(html).toContain('data-platform="ios" href="#ios-install"');
  const fallback = dialog.match(/<noscript>[\s\S]*?<\/noscript>/)?.[0];
  expect(fallback).toContain(".ios-install:target");
  expect(fallback).toContain(site + "ios/source.json");
  expect(fallback).toContain(site + "ios/beta.json");
  expect(fallback).toContain("ios-sideload.zh-CN.md");
  expect(fallback).toContain("ios-sideload.md");
});

it("keeps the version compact and exposes system requirements in its tooltip", async () => {
  expect(dialog.match(/data-i18n="ios.guide"/g)).toHaveLength(1);
  expect(dialog).toContain('data-href-zh="https://github.com/lei-ctyh/MacroHardTodo/blob/master/docs/ios-sideload.zh-CN.md"');
  expect(dialog).toContain('data-href-en="https://github.com/lei-ctyh/MacroHardTodo/blob/master/docs/ios-sideload.md"');
  const { get, respond, english } = page("#ios-install");
  await respond("./ios/source.json", source("0.4.2", stableDownload));
  expect(get("status").textContent).toBe("v0.4.2");
  expect(get("status").title).toContain("支持 iOS 16.4 及以上");
  english.click();
  expect(get("status").textContent).toBe("v0.4.2");
  expect(get("status").title).toContain("Requires iOS 16.4 or later");
});

it("keeps secondary actions behind More, including after reopening the dialog", () => {
  const { get, iosCard } = page("#download");
  iosCard.click();
  expect(get("options").hidden).toBe(true);
  expect(get("more").getAttribute("aria-expanded")).toBe("false");
  const options = dialog.match(/<div id="ios-options" hidden>([\s\S]*?)<\/div>/)?.[1];
  for (const id of ["copy", "download", "switch"]) expect(options).toContain('id="ios-' + id + '"');
  get("more").click();
  expect(get("options").hidden).toBe(false);
  expect(get("more").getAttribute("aria-expanded")).toBe("true");
  get("switch").click();
  expect(get("options").hidden).toBe(false);
  get("close").click();
  iosCard.click();
  expect(get("options").hidden).toBe(true);
  get("more").click();
  get("more").click();
  expect(get("options").hidden).toBe(true);
});

it("reveals the source only on copy failure and clears it on retry or channel change", async () => {
  const { get, writeText, selectAllChildren } = page("#ios-install");
  expect(get("address").hidden).toBe(true);
  writeText.mockRejectedValueOnce(new Error("blocked"));
  await get("copy").click();
  expect(get("address").hidden).toBe(false);
  expect(selectAllChildren).toHaveBeenCalledWith(get("address"));
  await get("copy").click();
  expect(get("address").hidden).toBe(true);
  writeText.mockRejectedValueOnce(new Error("blocked"));
  await get("copy").click();
  get("switch").click();
  expect(get("address").hidden).toBe(true);
  expect(get("address").textContent).toBe(site + "ios/beta.json");
});

it("opens only on demand and returns to the original view without leaving a Beta history entry", () => {
  const { get, iosCard, elements, location, responses } = page("?lang=en#download");
  expect(html).toContain('<dialog class="ios-install"');
  expect(get("install").open).toBe(false);
  expect(responses.has("./ios/source.json")).toBe(false);
  iosCard.click();
  expect(get("install").open).toBe(true);
  expect(get("page").hidden).toBe(true);
  expect(location.hash).toBe("#ios-install");
  get("switch").click();
  expect(location.searchParams.get("channel")).toBe("beta");
  get("close").click();
  expect(get("install").open).toBe(false);
  expect(location.href).toBe(site + "?lang=en#download");
  elements.get("primary-download")!.click();
  expect(get("install").open).toBe(true);
  expect(get("warning").hidden).toBe(true);
});

it("offers a QR code on desktop and omits it when already on an iPad", () => {
  expect(page("#ios-install", "Windows NT").get("page").hidden).toBe(false);
  expect(page("#ios-install", "iPad").get("page").hidden).toBe(true);
});

it("handles QR links, closing a direct visit, and returning to the download section", async () => {
  const { get, location, respond } = page("?channel=beta#ios-install");
  expect(get("install").open).toBe(true);
  expect(get("warning").hidden).toBe(false);
  get("close").click();
  expect(get("install").open).toBe(false);
  expect(location.href).toBe(site + "#download");
  await respond("./ios/beta.json", source(version, betaDownload));
  expect(get("install").open).toBe(false);
});

it("defaults unknown channels to stable and ignores stale responses after switching", async () => {
  const { get, english, iosCard, elements, location, listeners, respond, writeText } = page("?channel=invalid#ios-install");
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
  expect(get("switch").textContent).toBe("View stable");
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
  const { get, respond } = page("?channel=beta#ios-install");
  await respond("./ios/beta.json", source(version, betaDownload));
  await respond("./ios/source.json", source("0.4.10", stableDownload.replaceAll("0.4.2", "0.4.10")));
  expect(get("return").hidden).toBe(false);
  expect(get("download").href).toBe(betaDownload);
});

it("does not substitute stable, remote, or stale builds when a Beta source fails", async () => {
  const { get, respond, writeText, selectAllChildren } = page("?channel=beta&url=https://example.net#ios-install");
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
  expect(get("address").hidden).toBe(false);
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
