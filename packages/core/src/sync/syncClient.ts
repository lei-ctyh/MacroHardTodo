import type { SyncTransport } from "../store/adapter";
import { t } from "../i18n";
import { createLogger, formatLogError } from "../logging/logger";
import { createMergeStats, matchesRemote, mergeData } from "./merge";
import type { DB } from "../domain/model";

const log = createLogger("core.sync");

/**
 * RFC 9110 §13.1.1: `If-Match` uses strong comparison, so weak ETags (`W/"..."`)
 * always fail with HTTP 412. Return null when the validator cannot be used for `If-Match`.
 */
export function strongIfMatchTag(etag?: string | null): string | undefined {
  const trimmed = etag?.trim();
  if (!trimmed || trimmed === '""' || /^W\//i.test(trimmed)) return undefined;
  return trimmed;
}

export interface SyncConfig {
  url: string;
  user: string;
  password: string;
  encrypt: boolean;
  passphrase?: string;
}

export interface SyncOutcome {
  etag?: string | null;
  notModified?: boolean;
  db: DB;
  uploaded: boolean;
  message: string;
}

/** 允许用户填目录（自动补文件名）或直接填完整文件地址 */
export function resolveDataUrl(folderOrFile: string): string {
  const trimmed = folderOrFile.trim();
  if (/\.json$/i.test(trimmed)) return trimmed;
  const base = trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
  return `${base}MacroHardTodo/data.json`;
}

/** 测试连接时探测用户填写的目录（或 .json 文件的父目录），避免首次尚未建子目录时坚果云返回 409 */
export function resolveTestUrl(folderOrFile: string): string {
  const trimmed = folderOrFile.trim();
  if (/\.json$/i.test(trimmed)) {
    const slash = trimmed.lastIndexOf("/");
    return slash >= 0 ? trimmed.slice(0, slash + 1) : trimmed;
  }
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

async function decodeRemote(
  body: string,
  cfg: SyncConfig,
  transport: SyncTransport,
): Promise<DB> {
  let text = body.trim();
  try {
    return JSON.parse(text) as DB;
  } catch {
    if (!cfg.passphrase) {
      throw new Error(t("sync.errEncryptedNeedsPass"));
    }
    text = await transport.cryptoDecrypt(cfg.passphrase, text);
    try {
      return JSON.parse(text) as DB;
    } catch {
      throw new Error(t("sync.errInvalidDecrypted"));
    }
  }
}

function validateDB(value: unknown): DB {
  const db = value as DB;
  if (!db || typeof db !== "object" || !Array.isArray(db.lists) || !Array.isArray(db.tasks)) {
    throw new Error(t("sync.errInvalidFormat"));
  }
  return db;
}

async function createFolders(url: string, cfg: SyncConfig, transport: SyncTransport) {
  const folderUrl = url.replace(/[^/]+$/, "");
  const baseFolderUrl = resolveTestUrl(cfg.url);

  const dirs =
    baseFolderUrl !== folderUrl
      ? [baseFolderUrl, folderUrl, `${folderUrl}attachments`]
      : [folderUrl, `${folderUrl}attachments`];
  for (const dir of dirs) {
    try {
      await transport.webdavMkcol(dir, cfg.user, cfg.password);
    } catch (error) {
      if (/HTTP 429\b/.test(String(error))) throw error;
      /* 目录可能已存在或服务器不支持 MKCOL */
    }
  }

}

let sequence = 0;

/** Short-lived operation ID, independent of account and device identifiers. */
export function createSyncId(): string {
  return Date.now().toString(36) + "-" + (++sequence).toString(36);
}

export async function doSyncWith(
  local: DB,
  cfg: SyncConfig,
  transport: SyncTransport,
  ifNoneMatch?: string,
  syncId = createSyncId(),
  attempt = 1,
): Promise<SyncOutcome> {
  let stage = "download";
  let started = Date.now();
  const advance = (next: string, meta?: Record<string, unknown>) => {
    const now = Date.now();
    log.info("Sync stage finished", { syncId, attempt, stage, durationMs: now - started, ...meta });
    stage = next;
    started = now;
  };
  try {
    return await transfer(local, cfg, transport, ifNoneMatch, syncId, advance);
  } catch (error) {
    const status = /HTTP (\d{3})\b/.exec(String(error))?.[1];
    log.warn("Sync attempt failed", {
      syncId, attempt, stage, durationMs: Date.now() - started,
      error: formatLogError(error),
      status: status ? Number(status) : undefined,
    });
    throw error;
  }
}

async function transfer(
  local: DB,
  cfg: SyncConfig,
  transport: SyncTransport,
  ifNoneMatch: string | undefined,
  syncId: string,
  advance: (next: string, meta?: Record<string, unknown>) => void,
): Promise<SyncOutcome> {
  const url = resolveDataUrl(cfg.url);
  const download = ifNoneMatch
    ? await transport.webdavDownload(url, cfg.user, cfg.password, ifNoneMatch)
    : await transport.webdavDownload(url, cfg.user, cfg.password);
  if (download?.notModified) {
    if (!ifNoneMatch) throw new Error(t("sync.errInvalidFormat"));
    return { db: local, uploaded: false, notModified: true, etag: ifNoneMatch, message: t("sync.upToDate") };
  }
  // A normal 304 poll exits above without filling the rotating diagnostic log.
  advance(download ? "decode" : "folders", { remoteChars: download?.body.length ?? 0 });
  if (!download) await createFolders(url, cfg, transport);

  let remote: DB | null = null;
  if (download?.body) {
    remote = validateDB(await decodeRemote(download.body, cfg, transport));
  }

  advance("merge", { taskCount: remote?.tasks.length ?? 0 });
  const stats = createMergeStats();
  let merged = remote ? mergeData(local, remote, stats) : local;

  advance("compare", { taskCount: merged.tasks.length, ...stats });
  const needsUpload = !remote || !(await matchesRemote(merged, remote));
  advance("serialize");
  if (!needsUpload) {
    return {
      db: merged,
      etag: download?.etag,
      uploaded: false,
      message: remote ? t("sync.upToDate") : t("sync.uploaded"),
    };
  }

  const upload = async (ifMatch: string | null | undefined, retry = false) => {
    const payload = JSON.stringify(merged);
    advance(cfg.encrypt ? "encrypt" : "upload");
    const body = cfg.encrypt
      ? await transport.cryptoEncrypt(cfg.passphrase ?? "", payload)
      : payload;
    if (cfg.encrypt) advance("upload");
    const result = await transport.webdavUpload(url, cfg.user, cfg.password, body, ifMatch);
    advance(retry ? "conflict" : "download", { status: result.status });
    return result;
  };

  const initialIfMatch = strongIfMatchTag(download?.etag);
  if (download?.etag && !initialIfMatch) {
    log.warn("Weak or empty ETag from WebDAV; skipping If-Match (check reverse-proxy gzip)", {
      syncId,
    });
  }

  let result = await upload(initialIfMatch);
  if (result.precondition) {
    log.warn("WebDAV conflict, retrying after download", { syncId, status: result.status });
    const again = await transport.webdavDownload(url, cfg.user, cfg.password);
    advance("decode", { remoteChars: again?.body.length ?? 0 });
    if (again?.body) {
      const latest = validateDB(await decodeRemote(again.body, cfg, transport));
      advance("merge", { taskCount: latest.tasks.length });
      const retryStats = createMergeStats();
      merged = mergeData(merged, latest, retryStats);
      advance("serialize", { taskCount: merged.tasks.length, ...retryStats });
    }
    if (!again?.body || !again.etag) throw new Error(t("sync.errConflict"));
    const retryIfMatch = strongIfMatchTag(again.etag);
    if (!retryIfMatch) {
      log.warn("WebDAV returned weak ETag on 412 retry; skipping If-Match after merge", {
        syncId,
      });
    }
    result = await upload(retryIfMatch, true);
    if (result.precondition) {
      throw new Error(t("sync.errConflict"));
    }
  }

  return {
    db: merged,
    etag: result.etag,
    uploaded: true,
    message: remote ? t("sync.mergedAndUploaded") : t("sync.createdAndUploaded"),
  };
}
