import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const mobile = (file: string) =>
  readFileSync(path.resolve(import.meta.dirname, "../apps/mobile", file), "utf8");

function titleInput(source: string, value: string) {
  const input = source.match(/<AppTextInput\b[\s\S]*?\/>/g)
    ?.find((tag) => tag.includes(`value={${value}}`));
  expect(input).toContain("multiline");
  expect(input).toContain('submitBehavior="newline"');
  expect(input).not.toContain("onSubmitEditing");
  return input;
}

describe("mobile multiline titles (#39)", () => {
  it("reserves Return for newlines and submits quick add via the send button", () => {
    const source = mobile("src/components/QuickAddBar.tsx");
    titleInput(source, "quickTitle");
    expect(source).toContain("onPress={handleQuickAdd}");
    expect(source).toContain("title: trimmed");
    expect(source).toContain("const trimmed = quickTitle.trim()");
  });

  it("lets the detail editor grow with the full title", () => {
    const input = titleInput(mobile("app/task/[id].tsx"), "task.title");
    expect(input).toContain("scrollEnabled={false}");
    expect(input).not.toContain("numberOfLines");
  });

  it("renders the full title even when search highlighting is active", () => {
    const source = mobile("src/components/SwipeableTaskCard.tsx");
    const title = source.match(/<Text\b[^>]*>\s*\{renderHighlightedText\(task\.title, highlightQuery\)\}/)?.[0];
    expect(title).toContain("styles.title");
    expect(title).not.toContain("numberOfLines");
    expect(source.match(/\btitle: \{[^}]+\}/)?.[0]).not.toMatch(/\b(height|maxHeight):/);
  });
});
