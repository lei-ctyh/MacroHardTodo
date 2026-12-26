import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isTitleCommit } from "../src/components/task/useTitleTextarea";

describe("multiline task titles", () => {
  const enter = { key: "Enter", shiftKey: false, isComposing: false, keyCode: 13 };

  it("keeps Enter for submission and Shift+Enter for a native newline", () => {
    expect(isTitleCommit(enter)).toBe(true);
    expect(isTitleCommit({ ...enter, shiftKey: true })).toBe(false);
    expect(isTitleCommit({ ...enter, key: "Escape" })).toBe(false);
  });

  it("does not submit or blur while accepting an IME candidate", () => {
    expect(isTitleCommit({ ...enter, isComposing: true })).toBe(false);
    expect(isTitleCommit({ ...enter, keyCode: 229 })).toBe(false);
  });

  it("preserves paragraphs and wraps long words in list cards", () => {
    const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
    const rule = css.match(/^\.task-title\s*\{([^}]*)\}/m)?.[1];
    expect(rule).toContain("white-space: pre-wrap");
    expect(rule).toContain("overflow-wrap: anywhere");
    expect(css).toMatch(/^\.detail-scroll\s*\{[^}]*scrollbar-gutter: stable/m);
  });
});
