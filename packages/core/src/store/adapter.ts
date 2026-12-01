import type { Attachment, DB } from "../domain/model";

export interface LoadResult {
  db: DB | null;
  path: string;
  warning?: string | null;
}

export interface WebdavDownloadResult {
  body: string;
  etag?: string | null;
}

export interface WebdavUploadResult {
  status: number;
  precondition: boolean;
  etag?: string | null;
}

export interface WebdavTestResult {
  status: number;
  server?: string;
}

export interface SyncTransport {
  cryptoEncrypt(passphrase: string, plaintext: string): Promise<string>;
  cryptoDecrypt(passphrase: string, payload: string): Promise<string>;
  webdavTest(url: string, username: string, password: string): Promise<WebdavTestResult>;
  webdavDownload(
    url: string,
    username: string,
    password: string,
  ): Promise<WebdavDownloadResult | null>;
  webdavUpload(
    url: string,
    username: string,
    password: string,
    body: string,
    ifMatch?: string | null,
  ): Promise<WebdavUploadResult>;
  webdavMkcol(url: string, username: string, password: string): Promise<{ status: number }>;
  webdavUploadBinary(
    url: string,
    username: string,
    password: string,
    base64: string,
  ): Promise<{ status: number }>;
  webdavDownloadBinary(
    url: string,
    username: string,
    password: string,
  ): Promise<string | null>;
}

export interface PlatformAdapter extends SyncTransport {
  loadDb(): Promise<LoadResult>;
  saveDb(db: DB): Promise<void>;
  exportData(path: string, content: string): Promise<void>;
  importData(path: string): Promise<string>;

  attachmentAdd(srcPath: string): Promise<Attachment>;
  attachmentRead(relPath: string): Promise<string>;
  attachmentSave(relPath: string, base64: string): Promise<void>;
  attachmentExists(relPath: string): Promise<boolean>;
  attachmentDelete(relPath: string): Promise<void>;
  attachmentReveal(relPath: string): Promise<void>;

  secretSet(key: string, value: string): Promise<void>;
  secretGet(key: string): Promise<string | null>;
  secretDelete(key: string): Promise<void>;

  /** 轻量本地键值存储（设备 ID、已上传附件索引等非敏感状态） */
  kvGet(key: string): Promise<string | null> | string | null;
  kvSet(key: string, value: string): Promise<void> | void;

  /** 可选同步读取初始设备 ID，避免首帧渲染生成临时 ID */
  kvGetSync?(key: string): string | null;

  /** 完成任务反馈（桌面播放 WebAudio 提示音，移动端可触发触觉反馈/音效） */
  playCompletionSound?(): void;

  /** DB 落盘后的扩展钩子（例如移动端刷新桌面小组件快照与本地通知调度） */
  onDbSaved?(db: DB): Promise<void> | void;
}
