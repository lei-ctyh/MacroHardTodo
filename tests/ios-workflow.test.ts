import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const workflow = (id: string) => readFileSync(".github/workflows/" + id + ".yml", "utf8");
const mobile = workflow("mobile-release");
const beta = workflow("ios-beta");
const pages = workflow("pages");

describe("iOS delivery boundaries", () => {
  it("keeps public builds explicit and on master without release or tag writes", () => {
    expect(beta).toMatch(/on:\s+workflow_dispatch:\s+permissions:/);
    expect(beta).toContain("github.ref == 'refs/heads/master'");
    expect(beta).toContain("uses: ./.github/workflows/mobile-release.yml");
    expect(beta).toContain("uses: ./.github/workflows/pages.yml");
    expect(beta).toContain("needs: build");
    for (const file of [mobile, beta, pages]) {
      expect(file).not.toMatch(/contents: write|git (tag|push)|gh release create/);
    }
  });
  it("ordinary self-tests keep the old platforms, version and IPA", () => {
    expect(mobile).toContain("options: [both, android, ios]");
    expect(mobile.split("workflow_call:")[0]).not.toContain("public_beta");
    expect(mobile).toMatch(/if: inputs.public_beta\s+env:[\s\S]*?npm run bump "\$BETA_VERSION"/);
    expect(mobile.indexOf("npm run bump")).toBeLessThan(mobile.indexOf("expo prebuild --platform ios"));
    expect(mobile).toMatch(/!inputs.public_beta[\s\S]*?macrohard-todo-ios-release/);
    for (const file of [mobile, pages]) {
      expect(file).toContain("ios-beta-" + "$" + "{{ github.run_id }}-" + "$" + "{{ github.run_attempt }}");
      expect(file).toContain("ios-beta.yml@refs/heads/master");
    }
  });
  it("dispatches Pages on master so release tags never enter the protected environment", () => {
    const trigger = workflow("pages-on-release");
    expect(trigger).toMatch(/on:\s+release:\s+types: \[published\]/);
    expect(trigger).toContain("startsWith(github.ref, 'refs/tags/v')");
    expect(trigger).toContain("actions: write");
    expect(trigger).toContain('gh workflow run pages.yml --repo "$GITHUB_REPOSITORY" --ref master');
    expect(trigger).not.toMatch(/checkout@|environment:|pages: write|contents: write/);
    expect(pages).not.toMatch(/^  release:|refs\/tags\/|actions: write/m);
    expect(pages).toContain("github.ref == 'refs/heads/master' &&");
    expect(pages).toContain("workflow_dispatch:");
  });
  it("regenerates the whole site before deploying and checks public files afterwards", () => {
    expect(pages).toContain("ref: refs/heads/master");
    expect(pages).toContain("queue: max");
    expect(pages).toContain("steps.sources.outputs.pending != 'true' &&");
    expect(pages).not.toContain("cancel-in-progress: true");
    for (const file of ["ios-beta.svg","ios-stable.svg","demo/index.html","assets/logo.png"]) {
      expect(pages).toContain(file);
    }
    const stages = ["generate-ios-source.mjs generate", "actions/upload-pages-artifact@",
      "actions/deploy-pages@", "generate-ios-source.mjs verify"].map(step => pages.indexOf(step));
    expect(stages.every((n,i) => n >= 0 && (!i || n > stages[i-1]))).toBe(true);
    expect(workflow("release")).toContain("ios-sideload.zh-CN.md");
  });
});
