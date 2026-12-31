import { expect, it, vi } from "vitest";
import { createDB, createTask, DEFAULT_LIST_ID } from "@macrohard-todo/core";
import {
  sameWidgetSnapshotInputs,
  widgetSnapshotInputKey,
  writeWidgetSnapshot,
} from "../apps/mobile/src/adapter/widgetSnapshotWriter";

it("publishes all 5000 rows per view in order and yields between views", async () => {
  const entries = Array.from({ length: 5000 }, (_, id) => ({ id, title: `中文\n${id}` }));
  const header = { days: [], listViewOptions: ["all", "completed"] };
  const chunks: string[] = [];
  let published = "";
  await writeWidgetSnapshot(header, header.listViewOptions, (key) => {
    expect(chunks.length).toBe(header.listViewOptions.indexOf(key) + 1);
    return { key, entries };
  }, async (chunk, append) => {
    expect(append).toBe(chunks.length > 0);
    chunks.push(chunk);
  }, async () => { published = chunks.join(""); }, () => true);
  expect(JSON.parse(published)).toEqual({ ...header, listViews: header.listViewOptions.map(key => ({ key, entries })) });
});

it("never publishes a stale or incomplete snapshot", async () => {
  const publish = vi.fn();
  const build = vi.fn(() => ({}));
  await writeWidgetSnapshot({}, [1], build, async () => {}, publish, () => false);
  expect(build).not.toHaveBeenCalled();
  await expect(writeWidgetSnapshot({}, [1], build, async (_, append) => {
    if (append) throw new Error("disk full");
  }, publish, () => true)).rejects.toThrow("disk full");
  expect(publish).not.toHaveBeenCalled();
});

it("skips widget snapshot rebuilds for UI-only settings and invalidates on data or day changes", () => {
  const base = createDB("w1");
  const baseKey = widgetSnapshotInputKey(base, "2026-12-31");
  expect(sameWidgetSnapshotInputs(null, baseKey)).toBe(false);

  const uiOnly = {
    ...base,
    settings: {
      ...base.settings,
      collapsedSections: { "smart:all": ["completed"] },
      lastSyncAt: Date.now(),
    },
  };
  expect(sameWidgetSnapshotInputs(baseKey, widgetSnapshotInputKey(uiOnly, "2026-12-31"))).toBe(true);
  expect(sameWidgetSnapshotInputs(baseKey, widgetSnapshotInputKey(uiOnly, "2027-01-01"))).toBe(false);

  const taskAdded = {
    ...base,
    tasks: [...base.tasks, createTask("w1", { listId: DEFAULT_LIST_ID, title: "new" })],
  };
  expect(sameWidgetSnapshotInputs(baseKey, widgetSnapshotInputKey(taskAdded, "2026-12-31"))).toBe(false);

  const sortChanged = {
    ...base,
    settings: { ...base.settings, sortBy: { "smart:myday": "due" as const } },
  };
  expect(sameWidgetSnapshotInputs(baseKey, widgetSnapshotInputKey(sortChanged, "2026-12-31"))).toBe(false);
});
