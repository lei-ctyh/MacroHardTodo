import { describe, expect, it } from "vitest";
import {
  DEFAULT_DETAIL_PANEL_WIDTH,
  MAX_DETAIL_PANEL_WIDTH,
  MIN_DETAIL_PANEL_WIDTH,
  THEME_COLORS,
  clampDetailPanelWidth,
  createDB,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  hsvToRgb,
  isCustomThemeColor,
  isLightThemeColor,
  listAccentColor,
  mergeDB,
  normalizeDb,
  normalizeHexColor,
  parseGradientStops,
  rgbToHex,
  rgbToHsv,
  themeAccent,
} from "../src";

function luminanceOf(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) throw new Error(`invalid hex: ${hex}`);
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
}

describe("theme RGB helpers and light-theme accent contrast (#38)", () => {
  it("normalizes and converts hex and RGB values with clamping", () => {
    expect(normalizeHexColor("#AbC")).toBe("#aabbcc");
    expect(normalizeHexColor(" 2564CF ")).toBe("#2564cf");
    expect(normalizeHexColor("#12345")).toBeUndefined();
    expect(normalizeHexColor("not-a-color")).toBeUndefined();

    expect(hexToRgb("#2564cf")).toEqual({ r: 37, g: 100, b: 207 });
    expect(hexToRgb("zzz")).toBeUndefined();

    expect(rgbToHex(37, 100, 207)).toBe("#2564cf");
    expect(rgbToHex(-10, 300, 127.6)).toBe("#00ff80");
    expect(rgbToHex(Number.NaN, 0, 255)).toBe("#0000ff");

    const hsv = hexToHsv("#2564cf")!;
    expect(hsv.h).toBeGreaterThanOrEqual(210);
    expect(hsv.h).toBeLessThanOrEqual(225);
    expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toBe("#2564cf");
    expect(hsvToRgb(0, 1, 1)).toEqual({ r: 255, g: 0, b: 0 });
    expect(rgbToHsv(0, 0, 0)).toEqual({ h: 0, s: 0, v: 0 });
  });

  it("classifies preset and custom theme colors into light vs dark backgrounds", () => {
    for (const preset of THEME_COLORS) {
      expect(isLightThemeColor(preset.value)).toBe(Boolean(preset.light));
      expect(isCustomThemeColor(preset.value)).toBe(false);
    }

    expect(isLightThemeColor("#f5f0dc")).toBe(true);
    expect(isLightThemeColor("#ffffff")).toBe(true);
    expect(isLightThemeColor("#2564cf")).toBe(false);
    expect(isLightThemeColor("#111827")).toBe(false);
    expect(isLightThemeColor(undefined)).toBe(false);

    expect(isCustomThemeColor("#3b82f6")).toBe(true);
    expect(isCustomThemeColor(undefined)).toBe(false);
    expect(parseGradientStops("#3b82f6")).toEqual(["#3b82f6", "#3b82f6"]);
  });

  it("keeps light-theme derived list accents readable while preserving hue and manual override", () => {
    const lightPresets = THEME_COLORS.filter((c) => c.light);
    expect(lightPresets.length).toBeGreaterThan(0);

    for (const preset of lightPresets) {
      const lightModeAccent = listAccentColor({ color: preset.value }, false);
      const darkModeAccent = listAccentColor({ color: preset.value }, true);
      expect(luminanceOf(lightModeAccent)).toBeLessThanOrEqual(0.5);
      expect(luminanceOf(darkModeAccent)).toBeGreaterThanOrEqual(0.65);
    }

    // Mint theme stays visibly green-hued on light sidebar
    const mint = THEME_COLORS.find((c) => c.labelKey === "theme.color.mint")!;
    const mintRgb = hexToRgb(listAccentColor({ color: mint.value }, false))!;
    expect(mintRgb.g).toBeGreaterThan(mintRgb.r);
    expect(mintRgb.g).toBeGreaterThan(mintRgb.b);

    // Light pink stays visibly reddish/pink
    const pink = THEME_COLORS.find((c) => c.labelKey === "theme.color.pink")!;
    const pinkRgb = hexToRgb(listAccentColor({ color: pink.value }, false))!;
    expect(pinkRgb.r).toBeGreaterThan(pinkRgb.g);

    // Light gray stays neutral
    const lightGray = THEME_COLORS.find(
      (c) => c.labelKey === "theme.color.lightGray",
    )!;
    const grayRgb = hexToRgb(
      listAccentColor({ color: lightGray.value }, false),
    )!;
    expect(grayRgb.r).toBe(grayRgb.g);
    expect(grayRgb.g).toBe(grayRgb.b);

    // Red theme shows exact red stop
    const red = THEME_COLORS.find((c) => c.labelKey === "theme.color.red")!;
    expect(listAccentColor({ color: red.value }, false)).toBe("#b84a4a");

    // Manual list accent always wins over theme.color
    expect(
      listAccentColor({ color: mint.value, accent: "#c8564e" }, false),
    ).toBe("#c8564e");

    // Ultra-dark custom color is lifted for dark mode legibility
    const ultraDarkAccent = themeAccent({ color: "#0b1220" });
    expect(ultraDarkAccent).toBeDefined();
    expect(luminanceOf(ultraDarkAccent!.darkBase)).toBeGreaterThan(0.45);

    // Pure white custom color still produces a visible light-mode accent
    const whiteAccent = listAccentColor({ color: "#ffffff" }, false);
    expect(luminanceOf(whiteAccent)).toBeLessThanOrEqual(0.5);
  });

  it("syncs custom RGB theme.color across devices via mergeDB while keeping detailPanelWidth local", () => {
    const local = createDB("dev_desktop");
    const remote = createDB("dev_other");

    local.settings.detailPanelWidth = 460;
    remote.settings.detailPanelWidth = 300;
    remote.lists.push({
      id: "list_rgb",
      name: "RGB List",
      theme: { color: "#e67e22" },
      order: 1,
      createdAt: 100,
      updatedAt: 200,
      updatedBy: "dev_other",
    });

    const { db: merged } = mergeDB(local, remote);
    const syncedList = merged.lists.find((l) => l.id === "list_rgb");
    expect(syncedList?.theme?.color).toBe("#e67e22");
    expect(merged.settings.detailPanelWidth).toBe(460);
  });

  it("clamps and normalizes detailPanelWidth in settings", () => {
    expect(clampDetailPanelWidth(100)).toBe(MIN_DETAIL_PANEL_WIDTH);
    expect(clampDetailPanelWidth(999)).toBe(MAX_DETAIL_PANEL_WIDTH);
    expect(clampDetailPanelWidth(412.6)).toBe(413);

    const legacy = normalizeDb({ deviceId: "dev_1" });
    expect(legacy.settings.detailPanelWidth).toBe(DEFAULT_DETAIL_PANEL_WIDTH);

    const clamped = normalizeDb({
      deviceId: "dev_1",
      settings: {
        ...legacy.settings,
        detailPanelWidth: 900,
      },
    });
    expect(clamped.settings.detailPanelWidth).toBe(MAX_DETAIL_PANEL_WIDTH);

    const invalid = normalizeDb({
      deviceId: "dev_1",
      settings: {
        ...legacy.settings,
        detailPanelWidth: Number.NaN,
      },
    });
    expect(invalid.settings.detailPanelWidth).toBe(DEFAULT_DETAIL_PANEL_WIDTH);
  });
});
