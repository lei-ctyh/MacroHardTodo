import { describe, expect, it } from "vitest";
import {
  DEFAULT_LIST_ID,
  createTask,
  matchesQuery,
  normalizeQuery,
} from "@macrohard-todo/core";

describe("search", () => {
  it("normalizeQuery trims surrounding whitespace and lowercases ASCII", () => {
    expect(normalizeQuery("  Buy MILK  ")).toBe("buy milk");
    expect(normalizeQuery("   ")).toBe("");
    expect(normalizeQuery("\t周报\n")).toBe("周报");
  });

  it("empty or whitespace-only query matches every task", () => {
    const task = createTask("dev", { listId: DEFAULT_LIST_ID, title: "任意任务" });
    expect(matchesQuery(task, "")).toBe(true);
    expect(matchesQuery(task, "   \t ")).toBe(true);
  });

  it("matches across title, notes, tags, and active steps with case-insensitive multi-token AND", () => {
    const task = createTask("dev", {
      listId: DEFAULT_LIST_ID,
      title: "Prepare Q4 Roadmap",
      notes: "Sync with Design team about WebDAV",
      tags: ["Urgent", "Frontend"],
      steps: [
        {
          id: "s1",
          title: "Draft architecture doc",
          completed: false,
          order: 0,
          updatedAt: 1,
          updatedBy: "dev",
        },
        {
          id: "s2",
          title: "Obsolete secret keyword",
          completed: false,
          order: 1,
          updatedAt: 2,
          updatedBy: "dev",
          deletedAt: 2,
        },
      ],
    });

    expect(matchesQuery(task, "roadmap")).toBe(true);
    expect(matchesQuery(task, "q4 webdav urgent architecture")).toBe(true);
    expect(matchesQuery(task, "FRONTEND design")).toBe(true);
    // All tokens must match
    expect(matchesQuery(task, "roadmap nonexistent")).toBe(false);
    // Soft-deleted steps must not match
    expect(matchesQuery(task, "obsolete")).toBe(false);
    expect(matchesQuery(task, "secret")).toBe(false);
  });
});
