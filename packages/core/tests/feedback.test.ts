import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_LIST_ID,
  createDB,
  createTask,
  createTodoStore,
  normalizeDb,
  todayISO,
  type DB,
  type FeedbackEvent,
  type PlatformAdapter,
  type Settings,
} from "@macrohard-todo/core";

function createFeedbackTestAdapter(initial?: DB | null) {
  const kv = new Map<string, string>();
  let storedDb: DB | null = initial ?? null;
  const playCompletionSound = vi.fn();
  const playStepCompletionSound = vi.fn();
  const feedbackEvents: { event: FeedbackEvent; settings: Settings }[] = [];

  const adapter: PlatformAdapter = {
    loadDb: async () => ({ db: storedDb, path: "memory://todo-data.json" }),
    saveDb: async (db) => {
      storedDb = db;
    },
    exportData: async () => {},
    importData: async () => "{}",
    attachmentAdd: async () => {
      throw new Error("not implemented");
    },
    attachmentRead: async () => "",
    attachmentSave: async () => {},
    attachmentExists: async () => false,
    attachmentDelete: async () => {},
    attachmentReveal: async () => {},
    secretSet: async () => {},
    secretGet: async () => null,
    secretDelete: async () => {},
    cryptoEncrypt: async (_p, plain) => plain,
    cryptoDecrypt: async (_p, payload) => payload,
    webdavTest: async () => ({ status: 207 }),
    webdavDownload: async () => null,
    webdavUpload: async () => ({ status: 201, precondition: false }),
    webdavMkcol: async () => ({ status: 201 }),
    webdavUploadBinary: async () => ({ status: 201 }),
    webdavDownloadBinary: async () => null,
    kvGet: (k) => kv.get(k) ?? null,
    kvSet: (k, v) => {
      kv.set(k, v);
    },
    playCompletionSound,
    playStepCompletionSound,
    onFeedback: (event, settings) => {
      feedbackEvents.push({ event, settings });
    },
  };

  return { adapter, playCompletionSound, playStepCompletionSound, feedbackEvents };
}

it("resumes a legacy quarterly series when an overdue task is reopened and completed again", async () => {
  const db = createDB("quarterly");
  const task = createTask(db.deviceId, { listId: DEFAULT_LIST_ID, title: "季度更换", order: 0 });
  db.tasks.push({
    ...task, completed: true, completedAt: new Date(2026, 11, 28).getTime(),
    dueDate: "2026-12-22", dueTime: "09:00",
    reminderAt: new Date(2026, 11, 22, 13).getTime(),
    recurrence: { freq: "monthly", interval: 3, occurrenceIndex: 1, endDate: "0001-01-01", totalOccurrences: 0 },
  });
  const store = createTodoStore(createFeedbackTestAdapter(db).adapter);
  await store.getState().init();
  const { toggleComplete } = store.getState();
  for (let i = 0; i < 2; i++) {
    toggleComplete(task.id);
    toggleComplete(task.id);
  }
  const tasks = store.getState().db.tasks.filter(t => !t.deletedAt);
  expect(tasks).toHaveLength(2);
  expect(tasks[0].recurrence?.endDate).toBeUndefined();
  expect(tasks[1]).toMatchObject({
    completed: false, listId: task.listId, dueDate: "2027-03-22", dueTime: "09:00",
    reminderAt: new Date(2027, 2, 22, 13).getTime(), seriesId: task.id,
  });
});

describe("undo recurring completion", () => {
  async function fixture() {
    const db = createDB("undo");
    const task = createTask(db.deviceId, {
      listId: DEFAULT_LIST_ID, title: "Recurring", order: 0,
      dueDate: "2026-12-22", recurrence: { freq: "daily", interval: 1, basis: "completion" },
    });
    db.tasks.push(task);
    const { adapter } = createFeedbackTestAdapter(db);
    const retained = vi.fn();
    const store = createTodoStore({ ...adapter, onRecurrenceRetained: retained });
    await store.getState().init();
    const toggle = () => store.getState().toggleComplete(task.id);
    const live = () => store.getState().db.tasks.filter(t => !t.deletedAt);
    toggle();
    return { store, toggle, retained, live, next: live()[1] };
  }

  it("retracts only the generated successor and leaves independent copies intact", async () => {
    const { store, toggle, next, live, retained } = await fixture();
    store.getState().duplicateTask(next.id);
    toggle();
    expect(live()).toHaveLength(2);
    expect(live()[1].previousOccurrenceId).toBeUndefined();
    expect(store.getState().db.tasks.find(t => t.id === next.id)?.recurrenceRetracted).toBe(true);
    expect(retained).not.toHaveBeenCalled();
  });

  it("keeps edited instances, notifies once and avoids a second successor on a later day", async () => {
    const { store, toggle, next, live, retained } = await fixture();
    store.getState().updateTask(next.id, { title: "Edited" });
    toggle();
    expect(retained).toHaveBeenCalledTimes(1);
    const clock = vi.spyOn(Date, "now").mockReturnValue(next.createdAt + 86400000);
    try {
      toggle();
      expect(live()).toHaveLength(2);
      expect(live()[1].title).toBe("Edited");
    } finally {
      clock.mockRestore();
    }
  });

  it("never retracts an already completed successor", async () => {
    const { store, toggle, next, live, retained } = await fixture();
    store.getState().toggleComplete(next.id);
    toggle();
    expect(live()).toHaveLength(3);
    expect(live()[1].completed).toBe(true);
    expect(retained).not.toHaveBeenCalled();
  });
});

describe("completion sound and tiered feedback adapter contract", () => {
  it("plays task completion sound only on incomplete -> complete and always decouples onFeedback", async () => {
    const db = createDB("dev_feedback");
    const todo = createTask(db.deviceId, {
      listId: DEFAULT_LIST_ID,
      title: "Write tests",
      order: 0,
    });
    db.tasks.push(todo);

    const { adapter, playCompletionSound, feedbackEvents } =
      createFeedbackTestAdapter(db);
    const store = createTodoStore(adapter);
    await store.getState().init();

    // 完成任务：触发 task-complete + 提示音
    store.getState().toggleComplete(todo.id);
    expect(playCompletionSound).toHaveBeenCalledTimes(1);
    expect(feedbackEvents.map((e) => e.event)).toEqual(["task-complete"]);

    // 取消完成：仅触发 task-uncomplete，绝不播放完成音
    store.getState().toggleComplete(todo.id);
    expect(playCompletionSound).toHaveBeenCalledTimes(1);
    expect(feedbackEvents.map((e) => e.event)).toEqual([
      "task-complete",
      "task-uncomplete",
    ]);

    // 关闭完成提示音：仍触发 onFeedback（触觉独立），但不播放音效
    store.getState().updateSettings({ playCompletionSound: false });
    store.getState().toggleComplete(todo.id);
    expect(playCompletionSound).toHaveBeenCalledTimes(1);
    expect(feedbackEvents.map((e) => e.event)).toEqual([
      "task-complete",
      "task-uncomplete",
      "task-complete",
    ]);
  });

  it("ignores toggleComplete on calendar events without firing sound or feedback", async () => {
    const db = createDB("dev_event");
    const event = createTask(db.deviceId, {
      listId: DEFAULT_LIST_ID,
      title: "Team Sync",
      order: 0,
      kind: "event",
      startDate: todayISO(),
      dueDate: todayISO(),
    });
    db.tasks.push(event);

    const { adapter, playCompletionSound, feedbackEvents } =
      createFeedbackTestAdapter(db);
    const store = createTodoStore(adapter);
    await store.getState().init();

    store.getState().toggleComplete(event.id);
    expect(playCompletionSound).not.toHaveBeenCalled();
    expect(feedbackEvents).toHaveLength(0);
  });

  it("emits step, star, and My Day feedback events with sound gating", async () => {
    const db = createDB("dev_steps");
    const todo = createTask(db.deviceId, {
      listId: DEFAULT_LIST_ID,
      title: "Release v0.3",
      order: 0,
    });
    db.tasks.push(todo);

    const {
      adapter,
      playCompletionSound,
      playStepCompletionSound,
      feedbackEvents,
    } = createFeedbackTestAdapter(db);
    const store = createTodoStore(adapter);
    await store.getState().init();

    store.getState().addStep(todo.id, "Verify sound assets");
    const stepId = store.getState().db.tasks.find((t) => t.id === todo.id)!.steps[0].id;

    // 勾选子步骤：触发 step-complete + 子步骤轻音（不触发主任务音）
    store.getState().toggleStep(todo.id, stepId);
    expect(playStepCompletionSound).toHaveBeenCalledTimes(1);
    expect(playCompletionSound).not.toHaveBeenCalled();

    // 取消子步骤：触发 step-uncomplete，不播音
    store.getState().toggleStep(todo.id, stepId);
    expect(playStepCompletionSound).toHaveBeenCalledTimes(1);

    // 标星 / 取消标星
    store.getState().toggleImportance(todo.id);
    store.getState().toggleImportance(todo.id);

    // 加入 / 重复加入（幂等不重发）/ 移出「我的一天」
    const today = todayISO();
    store.getState().setMyDay(todo.id, today);
    store.getState().setMyDay(todo.id, today);
    store.getState().setMyDay(todo.id, null);

    expect(feedbackEvents.map((e) => e.event)).toEqual([
      "step-complete",
      "step-uncomplete",
      "task-star",
      "task-unstar",
      "task-myday-add",
      "task-myday-remove",
    ]);
  });

  it("allows starring and unstarring events via toggleImportance", async () => {
    const db = createDB("dev_ev_star");
    const ev = createTask("dev_ev_star", {
      listId: DEFAULT_LIST_ID,
      kind: "event",
      title: "Team Summit",
      startDate: todayISO(),
      dueDate: todayISO(),
      isAllDay: true,
      order: 0,
    });
    db.tasks.push(ev);
    const { adapter, feedbackEvents } = createFeedbackTestAdapter(db);
    const store = createTodoStore(adapter);
    await store.getState().init();
    expect(ev.importance).toBe("normal");

    store.getState().toggleImportance(ev.id);
    expect(
      store.getState().db.tasks.find((t) => t.id === ev.id)?.importance,
    ).toBe("high");

    store.getState().toggleImportance(ev.id);
    expect(
      store.getState().db.tasks.find((t) => t.id === ev.id)?.importance,
    ).toBe("normal");

    expect(feedbackEvents.map((e) => e.event)).toEqual([
      "task-star",
      "task-unstar",
    ]);
  });

  it("defaults settings.hapticsEnabled to true for legacy DBs and preserves explicit false", () => {
    const legacy = {
      schemaVersion: 1 as const,
      deviceId: "dev_legacy",
      lists: [],
      groups: [],
      tasks: [],
      shared: {},
      settings: {
        theme: "system" as const,
        playCompletionSound: true,
      },
    } as unknown as Partial<DB>;

    expect(normalizeDb(legacy).settings.hapticsEnabled).toBe(true);

    const disabled = normalizeDb({
      ...legacy,
      settings: {
        ...(legacy.settings as Settings),
        hapticsEnabled: false,
      },
    });
    expect(disabled.settings.hapticsEnabled).toBe(false);
  });

  it("clears stale completed flags on migrated events during normalizeDb and updateTask", async () => {
    const legacyEvent = createTask("dev_legacy", {
      listId: DEFAULT_LIST_ID,
      title: "Beijing Trip",
      order: 0,
      kind: "event",
      startDate: "2026-12-08",
      dueDate: "2026-12-08",
    });
    legacyEvent.completed = true;
    legacyEvent.completedAt = 1700000000000;

    const normalized = normalizeDb({
      schemaVersion: 1,
      deviceId: "dev_legacy",
      lists: [],
      groups: [],
      tasks: [legacyEvent],
      shared: {},
    });
    const migrated = normalized.tasks.find((t) => t.id === legacyEvent.id)!;
    expect(migrated.kind).toBe("event");
    expect(migrated.completed).toBe(false);
    expect(migrated.completedAt).toBeUndefined();

    const { adapter } = createFeedbackTestAdapter(normalized);
    const store = createTodoStore(adapter);
    await store.getState().init();
    store.getState().updateTask(legacyEvent.id, {
      completed: true,
      completedAt: 1700000000000,
    });
    const afterUpdate = store.getState().db.tasks.find((t) => t.id === legacyEvent.id)!;
    expect(afterUpdate.completed).toBe(false);
    expect(afterUpdate.completedAt).toBeUndefined();
  });

  it("supports setTaskTimeblock on todos, ignores events, and clears timeblock on duplicateTask", async () => {
    const db = createDB("dev_tb");
    const todo = createTask(db.deviceId, {
      listId: DEFAULT_LIST_ID,
      title: "Draft RFC",
      dueDate: "2026-12-20",
      order: 0,
    });
    const ev = createTask(db.deviceId, {
      listId: DEFAULT_LIST_ID,
      kind: "event",
      title: "Weekly Sync",
      startDate: "2026-12-16",
      dueDate: "2026-12-16",
      order: 1,
    });
    db.tasks.push(todo, ev);

    const { adapter } = createFeedbackTestAdapter(db);
    const store = createTodoStore(adapter);
    await store.getState().init();

    const tb = { date: "2026-12-16", startTime: "10:00", endTime: "11:00" };
    store.getState().setTaskTimeblock(todo.id, tb);
    store.getState().setTaskTimeblock(ev.id, tb);

    const updatedTodo = store.getState().db.tasks.find((t) => t.id === todo.id)!;
    const updatedEv = store.getState().db.tasks.find((t) => t.id === ev.id)!;
    expect(updatedTodo.timeblock).toEqual(tb);
    expect(updatedTodo.dueDate).toBe("2026-12-20");
    expect(updatedEv.timeblock).toBeUndefined();

    // Duplicate clears timeblock so copy does not collide on timeline
    store.getState().duplicateTask(todo.id);
    const copies = store.getState().db.tasks.filter((t) => t.title === "Draft RFC" && t.id !== todo.id);
    expect(copies).toHaveLength(1);
    expect(copies[0].timeblock).toBeUndefined();

    // Clear timeblock preserves todo and dueDate
    store.getState().setTaskTimeblock(todo.id, null);
    const cleared = store.getState().db.tasks.find((t) => t.id === todo.id)!;
    expect(cleared.timeblock).toBeUndefined();
    expect(cleared.dueDate).toBe("2026-12-20");
  });
});
