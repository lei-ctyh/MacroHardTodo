import { exitHistoryLines } from "../apps/mobile/src/logging/exitHistory";
import { expect, it, vi } from "vitest";
import { createLogQueue } from "../apps/mobile/src/logging/logQueue";

function setup() {
  let previous = "";
  let current = "";
  const files = {
    size: () => Buffer.byteLength(current),
    rotate: async () => { previous = current; current = ""; },
    append: async (line: string) => { current += line; },
    read: async () => previous + current,
  };
  const failed = vi.fn();
  return { files, failed, queue: createLogQueue(files, failed, 6) };
}

it("[D-FILES-01] rotates by UTF-8 byte size, preserving the most recent two files across restarts", async () => {
  const { queue, files, failed } = setup();
  queue.append("中");
  queue.append("a");
  queue.append("文");
  const snapshot = queue.read();
  queue.append("last");
  expect(await snapshot).toBe("中\na\n文\n");
  await queue.flush();
  expect(await createLogQueue(files, failed, 6).read()).toBe("文\nlast\n");
  expect(failed).not.toHaveBeenCalled();
});

it("[D-FILES-02] retains the crash marker on write failure and recovers on the next append", async () => {
  const { queue, files, failed } = setup();
  const clear = vi.fn();
  vi.spyOn(files, "append").mockRejectedValueOnce(new Error("disk full"));
  queue.append("fatal", clear);
  await queue.flush();
  expect(clear).not.toHaveBeenCalled();
  queue.append("oversize");
  queue.append("fatal", clear);
  expect(await queue.read()).toBe("fatal\n");
  expect(clear).toHaveBeenCalledOnce();
  expect(failed).toHaveBeenCalledTimes(2);
});

it("[D-FILES-03] exports only recent exit reasons, timestamps and sampled memory, without private fields", async () => {
  const exits = Array.from({ length: 6 }, (_, i) => ({
    timestamp: 1700000000000 - i, stage: "anr", pssKb: 123, rssKb: 456,
    description: "private text", trace: "private trace",
  }));
  const lines = await exitHistoryLines({ recentAbnormalExits: async () => exits });
  expect(lines).toHaveLength(5);
  expect(lines[0]).toContain("2023-11-14T22:13:20.000Z");
  expect(lines[0]).toContain('"stage":"anr"');
  expect(lines[0]).toContain('"pssKb":123');
  expect(lines[0]).toContain('"rssKb":456');
  expect(lines.join("")).not.toContain("private");
});

it("[D-FILES-04] keeps exports available with legacy native builds or unavailable OS history", async () => {
  expect(await exitHistoryLines()).toEqual([]);
  expect(await exitHistoryLines({})).toEqual([]);
  expect(await exitHistoryLines({ recentAbnormalExits: async () => { throw Error("denied"); } })).toEqual([]);
});
