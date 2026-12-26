import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

describe("desktop sidebar account header", () => {
  it("reserves a separate collapse target while the account text can shrink", () => {
    const wrapper = css.match(/^\.brand-wrap\s*\{([^}]*)\}/m)?.[1];
    expect(wrapper).toContain("display: flex");
    expect(wrapper).toContain("align-items: center");
    expect(wrapper).toContain("gap: 8px");
    const account = css.match(/^\.brand\s*\{([^}]*)\}/m)?.[1];
    expect(account).toContain("flex: 1");
    expect(account).toContain("min-width: 0");
    const toggle = css.match(/^\.sidebar-collapse-btn\s*\{([^}]*)\}/m)?.[1];
    expect(toggle).not.toContain("position: absolute");
    expect(toggle).toContain("flex: none");
    expect(toggle).toContain("width: 28px");
    expect(toggle).toContain("height: 28px");
  });
});

describe("desktop sidebar seam", () => {
  it("continues the sidebar background around the main corner without a visible border", () => {
    expect(css).toMatch(/^\.app-shell\s*\{[^}]*background:\s*var\(--bg-sidebar\)/m);
    const sidebar = css.match(/^\.sidebar\s*\{([^}]*)\}/m)?.[1];
    expect(sidebar).toContain("background: var(--bg-sidebar)");
    expect(sidebar).toContain("border-right: 1px solid transparent");
    expect(css).toMatch(/^\.main\s*\{[^}]*border-top-left-radius:\s*8px/m);
  });

  it("shows the divider on hover and throughout sidebar resizing", () => {
    expect(css).toMatch(/\.sidebar-resizer::after[^{]*\{[^}]*background:\s*transparent/);
    for (const selector of [".sidebar-resizer:hover::after", ".sidebar-resizing .sidebar-resizer::after"]) {
      const rule = css.split(selector)[1]?.split("}")[0];
      expect(rule).toContain("background: var(--border-strong)");
    }
  });

  it("keeps the drawer border in narrow windows", () => {
    expect(css).toMatch(/@media \(max-width: 760px\)\s*\{\s*\.sidebar\s*\{[^}]*border-right-color:\s*var\(--border\)/);
  });
});
