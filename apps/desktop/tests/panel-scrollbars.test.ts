import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const panels = ":is(.sidebar-scroll, .task-scroll, .detail-scroll, .suggest-scroll)";

describe("desktop panel scrollbars", () => {
  it("fades only the idle thumb and keeps the scrollbar hit area", () => {
    const idle = css.split(panels + ":not(")[1]?.split("}")[0];
    expect(idle).toContain(":hover, :focus-visible, :has(:focus-visible)");
    expect(idle).toContain("--panel-thumb: transparent");
    expect(idle).not.toMatch(/width|overflow|display/);
    expect(css).toContain("@media (hover: hover) and (forced-colors: none)");
    expect(css).toContain("@media (prefers-reduced-motion: no-preference)");
  });

  it("uses the shared visibility state even on themed task lists", () => {
    expect(css).toContain("background-color: var(--panel-thumb)");
    expect(css).not.toMatch(/\.task-scroll[^{}]*\{[^}]*scrollbar-(color|width):/);
    expect(css).toContain(panels + "::-webkit-scrollbar-thumb:hover");
    expect(css).toContain(panels + "::-webkit-scrollbar-thumb:active");
    expect(css).toMatch(/\.main\.on-image:not\(\.on-light\) \.task-scroll\s*\{[^}]*--scrollbar-thumb: rgba\(255/);
    expect(css).toMatch(/\[data-theme="dark"\] \.main\.on-color \.task-scroll\s*\{[^}]*--scrollbar-thumb: inherit/);
  });
});
