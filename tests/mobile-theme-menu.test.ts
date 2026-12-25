import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("mobile theme menu parity with desktop (#38)", () => {
  const sheetSrc = readFileSync(
    path.join(ROOT, "apps", "mobile", "src", "components", "ViewMenuSheet.tsx"),
    "utf8",
  );
  const listSrc = readFileSync(
    path.join(ROOT, "apps", "mobile", "app", "list", "[id].tsx"),
    "utf8",
  );

  it("separates list accent into its own sub-mode outside the theme screen", () => {
    expect(sheetSrc).toContain('| "accent"');
    expect(sheetSrc).toContain('mode === "accent"');
    expect(sheetSrc).toContain('onPress={() => setMode("accent")}');

    const themeStart = sheetSrc.indexOf(') : mode === "theme" ? (');
    const customizeStart = sheetSrc.indexOf(') : mode === "customize" ? (');
    expect(themeStart).toBeGreaterThan(-1);
    expect(customizeStart).toBeGreaterThan(themeStart);

    const themeBlock = sheetSrc.slice(themeStart, customizeStart);
    expect(themeBlock).not.toContain("LIST_ACCENT_COLORS");
    expect(themeBlock).not.toContain('t("theme.listAccent")');
    expect(sheetSrc).not.toContain('t("theme.listAccentHint")');
  });

  it("merges custom color and custom image into one segmented customize mode", () => {
    expect(sheetSrc).toContain('| "customize"');
    expect(sheetSrc).toContain('t("theme.customizeTitle")');
    expect(sheetSrc).toContain("<PickerValueRow");
    expect(sheetSrc).toContain('divider="top"');

    const customizeStart = sheetSrc.indexOf(') : mode === "customize" ? (');
    const groupStart = sheetSrc.indexOf(') : mode === "group" ? (');
    expect(customizeStart).toBeGreaterThan(-1);
    expect(groupStart).toBeGreaterThan(customizeStart);

    const customizeBlock = sheetSrc.slice(customizeStart, groupStart);
    expect(customizeBlock).toContain('t("theme.customColor")');
    expect(customizeBlock).toContain('t("theme.customImage")');
    expect(customizeBlock).toContain("<MobileColorPicker");
    expect(customizeBlock).toContain('t("theme.pickImage")');
    expect(customizeBlock).toContain('t("theme.replaceImage")');
    expect(customizeBlock).toContain('t("theme.deleteBackground")');
  });

  it("syncs Android/iOS status bar contrast with list background luminance", () => {
    expect(listSrc).toContain("setStatusBarStyle");
    expect(listSrc).toContain('const statusBarStyle = visual.light ? "dark" : "light"');
    expect(listSrc).toContain("useFocusEffect");
  });
});
