import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  configureLogger, createDB, createTask, DEFAULT_LIST_ID, formatDiagnosticLine, resetLogger,
} from "@macrohard-todo/core";
import {
  scheduleNotificationSync,
  syncNotificationsAndBadgeNow,
} from "../src/notifications/scheduler";
import { drainPendingWidgetActions } from "../src/adapter/widgetActions";
import { currentScreen, recordScreen } from "../src/logging/navigation";

const mock = vi.hoisted(() => ({ permission: vi.fn(), schedule: vi.fn(), clear: vi.fn(), badge: vi.fn() }));
vi.mock("../src/notifications/native", () => ({ Platform: { OS: "ios" },
  Notifications: {
    setNotificationHandler: vi.fn(), setBadgeCountAsync: mock.badge,
    getAllScheduledNotificationsAsync: async () => [],
    getPermissionsAsync: mock.permission, scheduleNotificationAsync: mock.schedule,
    IosAuthorizationStatus: { PROVISIONAL: 3 }, SchedulableTriggerInputTypes: { DATE: "date" },
  },
}));
vi.mock("../src/store/useMobileStore", () => ({
  useMobileStore: { getState: () => ({ db: { tasks: [] } }) },
}));
vi.mock("../src/adapter/mobileAdapter", () => ({
  readPendingWidgetActions: async () => [{ id: "secret-id", type: "toggle", taskId: "secret-task" }],
  clearPendingWidgetActions: mock.clear,
}));

const lines: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1750000000000);
  lines.length = 0;
  configureLogger({ sink: (entry) => lines.push(formatDiagnosticLine(entry)) });
});
afterEach(() => {
  resetLogger();
  vi.useRealTimers();
  vi.resetAllMocks();
  expect(lines.join("\n")).not.toContain("secret");
});

function reminders() {
  const db = createDB("secret-device");
  db.settings.reminderEnabled = true;
  db.tasks = [1, 2].map(n => createTask(db.deviceId, {
    title: "secret-title", listId: DEFAULT_LIST_ID, reminderAt: Date.now() + n * 60000,
  }));
  return db;
}

it("[D-MOBILE-01] distinguishes permission query errors from user denial", async () => {
  mock.permission.mockRejectedValueOnce(new TypeError("secret")).mockResolvedValue({ status: "denied" });
  const db = reminders();
  await syncNotificationsAndBadgeNow(db);
  await syncNotificationsAndBadgeNow(db);
  await syncNotificationsAndBadgeNow(db);
  expect(lines.join("\n")).toContain('"stage":"query","error":"TypeError"');
  const blocked = lines.filter(line => line.includes("Reminder scheduling blocked"));
  expect(blocked).toHaveLength(2);
  expect(blocked[0]).toContain('"mode":"unavailable"');
  expect(blocked[1]).toContain('"mode":"denied"');
  expect(mock.schedule).not.toHaveBeenCalled();
});

it("[D-MOBILE-02] aggregates scheduling failures and records recovery", async () => {
  mock.permission.mockResolvedValue({ granted: true });
  mock.schedule.mockRejectedValue(new Error("ENOSPC secret"));
  const db = reminders();
  await syncNotificationsAndBadgeNow(db);
  await syncNotificationsAndBadgeNow(db);
  mock.schedule.mockResolvedValue("secret-id");
  await syncNotificationsAndBadgeNow(db);
  const failures = lines.filter(line => line.includes("Reminder reconciliation failed"));
  expect(failures).toHaveLength(1);
  expect(failures[0]).toContain('"failedCount":2');
  expect(failures[0]).toContain("ENOSPC");
  expect(failures[0]).toContain('"stage":"schedule"');
  expect(lines[lines.length - 1]).toContain('"scheduledCount":2');
});

it("[D-MOBILE-03] reports widget queue cleanup failure and skipped tasks", async () => {
  mock.clear.mockRejectedValueOnce(new Error("EACCES secret"));
  await drainPendingWidgetActions();
  await drainPendingWidgetActions();
  expect(lines[1]).toContain('"stage":"clear"');
  expect(lines[1]).toContain("EACCES");
  expect(lines[lines.length - 1]).toContain('Widget queue drained {"count":1,"skippedCount":1}');
});

it("[D-MOBILE-04] stores only known route categories and suppresses consecutive duplicates", () => {
  recordScreen("task");
  recordScreen("task");
  recordScreen("secret-path");
  expect(currentScreen()).toBe("other");
  expect(lines).toHaveLength(2);
  expect(lines[0]).toContain('"stage":"task"');
});

it("skips debounced notification sync for UI-only settings but runs when tasks change", async () => {
  mock.permission.mockResolvedValue({ granted: true });
  const base = createDB("secret-device");
  base.settings.reminderEnabled = false;
  await syncNotificationsAndBadgeNow(base);
  mock.badge.mockClear();

  const uiOnly = {
    ...base,
    settings: {
      ...base.settings,
      collapsedSections: { "list:tasks": [] },
      lastSyncAt: Date.now(),
    },
  };
  scheduleNotificationSync(uiOnly, 50);
  await vi.advanceTimersByTimeAsync(100);
  expect(mock.badge).not.toHaveBeenCalled();

  const taskAdded = {
    ...base,
    tasks: [createTask(base.deviceId, { title: "secret-new", listId: DEFAULT_LIST_ID })],
  };
  scheduleNotificationSync(taskAdded, 50);
  await vi.advanceTimersByTimeAsync(100);
  expect(mock.badge).toHaveBeenCalledTimes(1);
});
