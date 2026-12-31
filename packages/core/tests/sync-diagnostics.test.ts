import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  configureLogger, createDB, createTask, DEFAULT_LIST_ID, doSyncWith,
  formatDiagnosticLine, resetLogger, type DB, type SyncTransport,
} from "@macrohard-todo/core";

const cfg = { user: "private-user", password: "private-password", url: "https://private-host/", encrypt: false };
const lines: string[] = [];
function transport(download: SyncTransport["webdavDownload"], upload = vi.fn(async () => ({ status: 201, precondition: false }))): SyncTransport {
  return {
    webdavDownload: download, webdavUpload: upload,
    webdavMkcol: vi.fn(), webdavTest: vi.fn(), webdavUploadBinary: vi.fn(),
    webdavDownloadBinary: vi.fn(), cryptoEncrypt: vi.fn(), cryptoDecrypt: vi.fn(),
  };
}
function task(key: string, updatedAt: number, updatedBy = "private-a") {
  const base = createTask(updatedBy, { listId: DEFAULT_LIST_ID, title: "private-title", order: 0 });
  return { ...base, id: `private-${key}`, updatedAt, updatedBy };
}
function response(db: DB) {
  return { body: JSON.stringify(db), etag: '"private-etag"' };
}

beforeEach(() => {
  lines.length = 0;
  configureLogger({ sink: entry => lines.push(formatDiagnosticLine(entry)) });
});
afterEach(() => {
  resetLogger();
  expect(lines.join("\n")).not.toContain("private-");
});

describe("sync diagnostics", () => {
  it("[D-SYNC-01] reports task winners without task data", async () => {
    const local = createDB("private-a");
    local.tasks = [task("edit", 1), task("delete", 1), task("keep", 3), task("same", 1)];
    const remote = { ...local, tasks: [task("add", 1), task("edit", 1, "private-b"),
      { ...task("delete", 2), deletedAt: Date.now() }, task("keep", 1), task("same", 1)] };
    const result = await doSyncWith(local, cfg, transport(async () => response(remote)));
    expect(result.db.tasks.filter(t => !t.deletedAt)).toHaveLength(4);
    const merge = lines.find(line => line.includes('"stage":"merge"'))!;
    expect(JSON.parse(merge.slice(merge.indexOf("{")))).toMatchObject({
      remoteAdded: 1, remoteUpdated: 1, remoteDeleted: 1, localKept: 1, versionTies: 1,
    });
  });

  it("[D-SYNC-02] diagnoses download timeout", async () => {
    const io = transport(async () => { throw new Error("Request timed out at private-host"); });
    await expect(doSyncWith(createDB("private-a"), cfg, io)).rejects.toThrow();
    expect(lines).toEqual([expect.stringMatching(/Sync attempt failed.*"stage":"download".*"error":"timeout"/)]);
  });

  it("[D-SYNC-03] diagnoses invalid remote data", async () => {
    const io = transport(async () => ({ body: "private-invalid", etag: null }));
    await expect(doSyncWith(createDB("private-a"), cfg, io)).rejects.toThrow();
    expect(lines).toContainEqual(expect.stringMatching(/Sync attempt failed.*"stage":"decode"/));
  });

  it("[D-SYNC-04] reports 412 retry and terminal conflict", async () => {
    const local = createDB("private-a");
    local.tasks = [task("local", 1)];
    const upload = vi.fn(async () => ({ status: 412, precondition: true }));
    const io = transport(async () => response(createDB("private-b")), upload);
    await expect(doSyncWith(local, cfg, io, undefined, "abc-1")).rejects.toThrow();
    expect(upload).toHaveBeenCalledTimes(2);
    expect(lines.every(line => line.includes('"syncId":"abc-1"'))).toBe(true);
    expect(lines).toContainEqual(expect.stringMatching(/conflict, retrying.*"status":412/));
    expect(lines).toContainEqual(expect.stringMatching(/Sync attempt failed.*"stage":"conflict"/));
  });
});
