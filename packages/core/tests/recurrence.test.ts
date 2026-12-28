import { beforeEach, describe, expect, it } from "vitest";
import {
  buildNextTask,
  describeRecurrence,
  nextOccurrence,
  nextOccurrenceOnOrAfter,
  nextDateForTask,
  recurringJumpPatch,
  recurrenceForEdit,
  toRRule,
  setActiveLocale,
} from "@macrohard-todo/core";
import type { Task } from "@macrohard-todo/core";

beforeEach(() => {
  setActiveLocale("zh-CN");
});

const now = Date.now();

it("ignores only the placeholder end date when advancing or exporting a legacy series", () => {
  const rule = { freq: "monthly", interval: 3, endDate: "0001-01-01" } as const;
  expect(nextOccurrence("2026-12-22", rule)).toBe("2027-03-22");
  expect(toRRule(rule)).not.toContain("UNTIL");
  expect(nextOccurrence("2026-12-22", { ...rule, endDate: "2027-03-21" })).toBeNull();
  expect(nextOccurrence("2026-12-22", { ...rule, totalOccurrences: 1 })).toBeNull();
});

describe("recurrence basis and overdue jumps", () => {
  it("uses the actual completion day and month instead of saved schedule anchors", () => {
    const quarterly = task({
      dueDate: "2026-12-22",
      recurrence: { freq: "monthly", interval: 3, anchorDay: 22, basis: "completion" },
    });
    expect(nextDateForTask(quarterly, "2026-12-28")).toBe("2027-03-28");
    const annual = task({
      dueDate: "2026-12-22",
      recurrence: { freq: "yearly", interval: 1, anchorDay: 22, anchorMonth: 11, basis: "completion" },
    });
    expect(nextDateForTask(annual, "2027-01-02")).toBe("2028-01-02");
  });

  it("retains implicit monthly and leap day anchors across clamping and rule edits", () => {
    const monthly = { freq: "monthly", interval: 1 } as const;
    const jan = task({ dueDate: "2027-01-31", recurrence: monthly });
    const feb = buildNextTask("A", jan, nextDateForTask(jan)!);
    expect(feb.dueDate).toBe("2027-02-28");
    expect(nextDateForTask(feb)).toBe("2027-03-31");
    expect(recurrenceForEdit(feb, monthly, feb.dueDate!).anchorDay).toBe(31);
    expect(recurrenceForEdit(feb, monthly, "2027-02-20").anchorDay).toBe(20);
    expect(nextOccurrenceOnOrAfter(jan.dueDate!, monthly, "2027-03-01")).toBe("2027-03-31");
    let annual = task({ dueDate: "2024-02-29", recurrence: { freq: "yearly", interval: 1 } });
    for (let i = 0; i < 4; i++) annual = buildNextTask("A", annual, nextDateForTask(annual)!);
    expect(annual.dueDate).toBe("2028-02-29");
  });

  it("counts skipped cycles and shifts reminders without exceeding limits or duplicating tasks", () => {
    const original = task({
      dueDate: "2026-12-01", reminderAt: new Date(2026, 11, 1, 13).getTime(),
      recurrence: { freq: "daily", interval: 1, totalOccurrences: 4, occurrenceIndex: 2 },
    });
    const jump = recurringJumpPatch(original, [original], "2026-12-03");
    expect(jump).toMatchObject({
      dueDate: "2026-12-03", reminderAt: new Date(2026, 11, 3, 13).getTime(),
      recurrence: { occurrenceIndex: 4 },
    });
    expect(nextDateForTask({ ...original, ...jump })).toBeNull();
    expect(recurringJumpPatch(original, [], "2026-12-04")).toBeNull();
    expect(recurringJumpPatch(original, [], "2026-12-01")).toBeNull();
    const sibling = task({ id: "t2", previousOccurrenceId: original.id });
    expect(recurringJumpPatch(original, [sibling], "2026-12-03")).toBeNull();
    expect(recurringJumpPatch(original, [task({ id: "t3", occurrenceKey: "t1:2026-12-03" })], "2026-12-03")).toBeNull();
    expect(recurringJumpPatch(original, [{ ...sibling, deletedAt: now }], "2026-12-03")).toEqual(jump);
  });
});

function task(over: Partial<Task> = {}): Task {
  return {
    id: "t1",
    listId: "l1",
    title: "重复任务",
    completed: false,
    createdAt: now,
    updatedAt: now,
    updatedBy: "A",
    importance: "normal",
    myDay: null,
    steps: [],
    attachments: [],
    order: 0,
    dueDate: "2026-11-23",
    ...over,
  };
}

describe("nextOccurrence", () => {
  it("每天", () => {
    expect(nextOccurrence("2026-11-23", { freq: "daily", interval: 1 })).toBe(
      "2026-11-24",
    );
  });

  it("每 3 天", () => {
    expect(nextOccurrence("2026-11-23", { freq: "daily", interval: 3 })).toBe(
      "2026-11-26",
    );
  });

  it("每周一（从周一开始应跳到下周一）", () => {
    expect(
      nextOccurrence("2026-11-23", {
        freq: "weekly",
        interval: 1,
        byWeekday: [1],
      }),
    ).toBe("2026-11-30");
  });

  it("每两周的周一、周三：同一周内还有周三", () => {
    // 2026-11-23 是周一，同一周内下一个是周三
    expect(
      nextOccurrence("2026-11-23", {
        freq: "weekly",
        interval: 2,
        byWeekday: [1, 3],
      }),
    ).toBe("2026-11-25");
    // 跳过一整周，再到下一个活动周的周一
    expect(
      nextOccurrence("2026-11-25", {
        freq: "weekly",
        interval: 2,
        byWeekday: [1, 3],
      }),
    ).toBe("2026-12-07");
  });

  it("每月 31 日会保留原始日号，遇到短月取月末", () => {
    expect(
      nextOccurrence("2026-01-31", {
        freq: "monthly",
        interval: 1,
        anchorDay: 31,
      }),
    ).toBe("2026-02-28");
    expect(
      nextOccurrence("2026-02-28", {
        freq: "monthly",
        interval: 1,
        anchorDay: 31,
      }),
    ).toBe("2026-03-31");
  });

  it("每年 2 月 29 日在平年落到 2 月 28 日，闰年回到 29 日", () => {
    const rule = { freq: "yearly" as const, interval: 1, anchorMonth: 1, anchorDay: 29 };
    expect(nextOccurrence("2028-02-29", rule)).toBe("2029-02-28");
    expect(nextOccurrence("2029-02-28", rule)).toBe("2030-02-28");
    expect(nextOccurrence("2031-02-28", rule)).toBe("2032-02-29");
  });

  it("每年", () => {
    expect(nextOccurrence("2026-11-23", { freq: "yearly", interval: 1 })).toBe(
      "2027-11-23",
    );
  });

  it("逾期补齐到今天或之后", () => {
    expect(
      nextOccurrenceOnOrAfter(
        "2026-11-08",
        { freq: "daily", interval: 1 },
        "2026-11-26",
      ),
    ).toBe("2026-11-26");
    // 2026-11-26 是周四，每周日的任务下一次是 11/29
    expect(
      nextOccurrenceOnOrAfter(
        "2026-11-01",
        { freq: "weekly", interval: 1, byWeekday: [0] },
        "2026-11-26",
      ),
    ).toBe("2026-11-29");
  });

  it("超过结束日期则停止", () => {
    expect(
      nextOccurrence("2026-11-23", {
        freq: "daily",
        interval: 1,
        endDate: "2026-11-23",
      }),
    ).toBeNull();
  });

  it("达到总次数则停止", () => {
    expect(
      nextOccurrence("2026-11-23", {
        freq: "daily",
        interval: 1,
        totalOccurrences: 2,
        occurrenceIndex: 2,
      }),
    ).toBeNull();
  });
});

describe("buildNextTask", () => {
  it("生成下一次实例并保留系列信息", () => {
    const src = task({
      seriesId: "series1",
      steps: [
        {
          id: "s1",
          title: "步骤",
          completed: true,
          order: 0,
          updatedAt: now,
          updatedBy: "A",
        },
      ],
      recurrence: { freq: "daily", interval: 1, occurrenceIndex: 1 },
      reminderAt: now,
    });
    const next = buildNextTask("B", src, "2026-11-24");
    expect(next.id).not.toBe(src.id);
    expect(next.seriesId).toBe("series1");
    expect(next.occurrenceKey).toBe("series1:2026-11-24");
    expect(next.completed).toBe(false);
    expect(next.dueDate).toBe("2026-11-24");
    expect(next.recurrence?.occurrenceIndex).toBe(2);
    expect(next.steps[0].completed).toBe(false);
    expect(next.steps[0].id).not.toBe("s1");
  });

  it("生成下一次实例时清空旧周期的专注时段 timeblock，避免新旧实例堆叠在同一天", () => {
    const src = task({
      seriesId: "series_tb",
      dueDate: "2026-12-16",
      timeblock: {
        date: "2026-12-16",
        startTime: "17:30",
        endTime: "19:00",
      },
      recurrence: { freq: "monthly", interval: 1, occurrenceIndex: 1 },
    });
    const next = buildNextTask("B", src, "2027-01-16");
    expect(next.dueDate).toBe("2027-01-16");
    expect(next.timeblock).toBeUndefined();
    expect(src.timeblock).toEqual({
      date: "2026-12-16",
      startTime: "17:30",
      endTime: "19:00",
    });
  });
});

describe("describeRecurrence", () => {
  it("中文描述", () => {
    expect(describeRecurrence({ freq: "daily", interval: 1 })).toBe("每天");
    expect(describeRecurrence({ freq: "weekly", interval: 2 })).toBe("每 2 周");
    expect(
      describeRecurrence({ freq: "weekly", interval: 1, byWeekday: [1, 3] }),
    ).toBe("每周 周一、周三");
  });
});
