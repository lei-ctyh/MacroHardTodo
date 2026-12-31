import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  DEFAULT_LIST_ID, configureLogger, createDB, createTask, createTodoStore, formatDiagnosticLine,
  resetLogger, type PlatformAdapter,
} from "@macrohard-todo/core";

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-20T10:00:00Z"));
  lines.length = 0;
  configureLogger({ sink: entry => lines.push(formatDiagnosticLine(entry)) });
});
afterEach(() => {
  vi.useRealTimers();
  resetLogger();
  expect(lines.join("\n")).not.toContain("PRIVATE");
});

function setup(overrides: Partial<PlatformAdapter> = {}) {
  const adapter = {
    saveDb: async () => {}, kvSet: async () => {}, exportData: async () => {},
    ...overrides,
  } as PlatformAdapter;
  const store = createTodoStore(adapter);
  store.setState({ ready: true, db: createDB("PRIVATE-device") });
  return store;
}

function metadata(event: string) {
  const line = lines.find(l => l.includes(event));
  expect(line).toBeDefined();
  return JSON.parse(line!.slice(line!.indexOf("{")));
}

it("[D-STORE-01] links task changes without recording titles or one entry per keypress", () => {
  const st = setup().getState();
  const id = st.addTask({ listId: DEFAULT_LIST_ID, title: "PRIVATE-title" })!;
  for (let i = 0; i < 20; i++) st.updateTask(id, { notes: `PRIVATE-${i}` });
  st.deleteTask(id);
  st.restoreTask(id);
  expect(lines.filter(l => l.includes("Task updated"))).toHaveLength(1);
  for (const event of ["Task added", "Task updated", "Task deleted", "Task restored"]) {
    expect(metadata(event).taskRef).toBe(1);
  }
  expect(lines.join("\n")).not.toContain(id);
});

it("[D-STORE-02] traces recurring successors and distinguishes retraction from retention", () => {
  const store = setup();
  const st = store.getState();
  const id = st.addTask({ listId: DEFAULT_LIST_ID, title: "PRIVATE", dueDate: "2026-12-20", recurrence: { freq: "daily", interval: 1 } })!;
  st.toggleComplete(id);
  const op = metadata("Task completed").operationId;
  expect(op).toBeTruthy();
  expect(metadata("Successor created")).toMatchObject({ operationId: op, taskRef: 2 });
  st.toggleComplete(id);
  expect(metadata("Successor retracted").operationId).toBe(metadata("Task reopened").operationId);
  st.toggleComplete(id);
  const next = store.getState().db.tasks.find(t => t.id !== id && !t.deletedAt)!;
  st.updateTask(next.id, { title: "PRIVATE-change" });
  st.toggleComplete(id);
  expect(metadata("Successor retained").taskRef).toBe(metadata("Task updated").taskRef);
});

it("[D-STORE-03] distinguishes list deletion from deletion of its tasks", () => {
  const store = setup();
  const st = store.getState();
  const listId = st.addList("PRIVATE-list")!;
  st.addTask({ listId, title: "PRIVATE" });
  st.deleteList(listId);
  expect(store.getState().db.tasks[0].listId).toBe(DEFAULT_LIST_ID);
  expect(metadata("List deleted, tasks moved to default").taskCount).toBe(1);
  expect(lines.join("\n")).not.toContain(listId);
});

it("[D-STORE-04] links each JSON and CSV operation to its count and duration", async () => {
  let content = "Title,List\nPRIVATE-title,Tasks";
  const store = setup({ importData: async () => content });
  const st = store.getState();
  await st.importCsv("PRIVATE.csv");
  content = JSON.stringify(store.getState().db);
  await st.importJson("PRIVATE.json");
  await st.exportJson("PRIVATE.json");
  await st.exportCsv("PRIVATE.csv");
  const started = lines.filter(l => l.includes("Data transfer started"));
  expect(started).toHaveLength(4);
  for (const line of started) {
    const meta = JSON.parse(line.slice(line.indexOf("{")));
    expect(meta.operationId).toBeTruthy();
    expect(lines.filter(l => l.includes(meta.operationId) && l.includes("Data transfer finished") && l.includes('"taskCount":1') && l.includes('"durationMs":0'))).toHaveLength(1);
  }
});

it("[D-STORE-05] reports import and export failures while propagating errors", async () => {
  const failed = async () => { throw Error("EACCES PRIVATE-path"); };
  const st = setup({ importData: failed, exportData: failed }).getState();
  for (const method of ["importJson", "importCsv", "exportJson", "exportCsv"] as const) {
    lines.length = 0;
    await expect(st[method]("PRIVATE-path")).rejects.toThrow("EACCES");
    expect(metadata("Data transfer failed")).toMatchObject({
      operationId: metadata("Data transfer started").operationId,
      stage: method.slice(0, 6), format: method.slice(6).toLowerCase(), error: "EACCES",
    });
    expect(lines.join("\n")).not.toContain("PRIVATE");
  }
});

async function failSave(kvSet: PlatformAdapter["kvSet"]) {
  const store = setup({ saveDb: async () => { throw Error("ENOSPC PRIVATE-path"); }, kvSet });
  store.getState().addTask({ listId: DEFAULT_LIST_ID, title: "PRIVATE" });
  await vi.advanceTimersByTimeAsync(301);
  expect(store.getState().saving).toBe("error");
  const failure = metadata("saveDb failed");
  expect(failure.error).toBe("ENOSPC");
  expect(failure.operationId).toBeTruthy();
  return failure.operationId;
}

it("[D-STORE-06] reports successful fallback when saving fails", async () => {
  const operationId = await failSave(async () => {});
  expect(metadata("Database fallback cached")).toMatchObject({ operationId, taskCount: 1 });
});

it("[D-STORE-07] reports both failures when storage and fallback are unavailable", async () => {
  const operationId = await failSave(async () => { throw Error("EIO PRIVATE-cache"); });
  expect(metadata("Database fallback failed")).toMatchObject({ operationId, error: "EIO" });
});

it("[D-STORE-08] distinguishes automatic cleanup from manual deletion and duplication", async () => {
  const db = createDB("PRIVATE-device");
  db.settings.autoPurgeCompletedDays = 7;
  const task = createTask(db.deviceId, { listId: DEFAULT_LIST_ID, title: "PRIVATE-title", order: 0 });
  db.tasks = [task, { ...task, id: "PRIVATE-old", completed: true, completedAt: Date.now() - 10 * 86400000 }];
  const store = setup({ loadDb: async () => ({ db, path: "PRIVATE" }), kvGet: async () => null });
  store.setState({ ready: false });
  await store.getState().init();
  expect(store.getState().db.tasks.find(t => t.id === "PRIVATE-old")?.deletedAt).toBeTruthy();
  expect(metadata("Automatic completed task cleanup")).toEqual({ taskCount: 1, retentionDays: 7 });
  store.getState().duplicateTask(task.id);
  expect(metadata("Task duplicated").taskRef).toBeGreaterThan(0);
});

it("[D-STORE-09] preserves the load failure category and records fallback recovery", async () => {
  const store = setup({
    loadDb: async () => { throw new Error("EACCES PRIVATE-path"); },
    kvGet: async key => key === "macrohard-todo-db" ? JSON.stringify(createDB("PRIVATE")) : null,
  });
  store.setState({ ready: false });
  await store.getState().init();
  expect(metadata("Database load failed").error).toBe("EACCES");
  expect(lines.join("\n")).toContain("Database fallback loaded");
  expect(store.getState().db.deviceId).toBe("PRIVATE");
});
