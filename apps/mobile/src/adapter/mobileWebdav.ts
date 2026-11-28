import type {
  WebdavDownloadResult,
  WebdavTestResult,
  WebdavUploadResult,
} from "@macrohard-todo/core";
import { base64ToBytes, bytesToBase64, utf8ToBytes } from "./mobileCrypto";

const REQUEST_TIMEOUT_MS = 30_000;

function basicAuthHeader(username: string, password: string): string {
  return `Basic ${bytesToBase64(utf8ToBytes(`${username}:${password}`))}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("请求超时（30 秒），请检查网络连接或 WebDAV 地址");
    }
    throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function mobileWebdavTest(
  url: string,
  username: string,
  password: string,
): Promise<WebdavTestResult> {
  const body =
    '<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/></d:prop></d:propfind>';
  const res = await fetchWithTimeout(url, {
    method: "PROPFIND",
    headers: {
      Authorization: basicAuthHeader(username, password),
      Depth: "0",
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-cache",
    },
    body,
  });
  return {
    status: res.status,
    server: res.headers.get("server") ?? "",
  };
}

export async function mobileWebdavDownload(
  url: string,
  username: string,
  password: string,
): Promise<WebdavDownloadResult | null> {
  const res = await fetchWithTimeout(url, {
    method: "GET",
    headers: {
      Authorization: basicAuthHeader(username, password),
      // 禁用 iOS NSURLSession HTTP 缓存，防止拉取到旧版 data.json
      "Cache-Control": "no-cache, no-store",
      Pragma: "no-cache",
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("认证失败，请检查用户名与密码（坚果云需使用应用密码）（HTTP 401）");
    }
    if (res.status === 403) {
      throw new Error("无权限读取该目录（HTTP 403）");
    }
    throw new Error(`下载失败（HTTP ${res.status}）`);
  }
  const body = await res.text();
  return {
    body,
    etag: res.headers.get("etag"),
  };
}

export async function mobileWebdavUpload(
  url: string,
  username: string,
  password: string,
  body: string,
  ifMatch?: string | null,
): Promise<WebdavUploadResult> {
  const headers: Record<string, string> = {
    Authorization: basicAuthHeader(username, password),
    "Content-Type": "application/json; charset=utf-8",
  };
  if (ifMatch && ifMatch !== '""') {
    headers["If-Match"] = ifMatch;
  }
  const res = await fetchWithTimeout(url, {
    method: "PUT",
    headers,
    body,
  });
  if (res.status === 412) {
    return { status: 412, precondition: true };
  }
  if (!res.ok) {
    const hint =
      res.status === 401
        ? "认证失败，请检查用户名与密码（坚果云需使用应用密码）"
        : res.status === 403
          ? "无权限写入该目录"
          : res.status === 404 || res.status === 409
            ? "目标目录不存在，请先在网盘中创建文件夹"
            : "上传失败";
    throw new Error(`${hint}（HTTP ${res.status}）`);
  }
  return {
    status: res.status,
    precondition: false,
    etag: res.headers.get("etag"),
  };
}

export async function mobileWebdavMkcol(
  url: string,
  username: string,
  password: string,
): Promise<{ status: number }> {
  const res = await fetchWithTimeout(url, {
    method: "MKCOL",
    headers: {
      Authorization: basicAuthHeader(username, password),
    },
  });
  return { status: res.status };
}

export async function mobileWebdavUploadBinary(
  url: string,
  username: string,
  password: string,
  base64: string,
): Promise<{ status: number }> {
  const bytes = base64ToBytes(base64);
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  );
  const res = await fetchWithTimeout(url, {
    method: "PUT",
    headers: {
      Authorization: basicAuthHeader(username, password),
      "Content-Type": "application/octet-stream",
    },
    body: arrayBuffer as unknown as BodyInit,
  });
  if (!res.ok) throw new Error(`上传附件失败（HTTP ${res.status}）`);
  return { status: res.status };
}

export async function mobileWebdavDownloadBinary(
  url: string,
  username: string,
  password: string,
): Promise<string | null> {
  const res = await fetchWithTimeout(url, {
    method: "GET",
    headers: {
      Authorization: basicAuthHeader(username, password),
      "Cache-Control": "no-cache, no-store",
      Pragma: "no-cache",
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`下载附件失败（HTTP ${res.status}）`);
  const buffer = await res.arrayBuffer();
  return bytesToBase64(new Uint8Array(buffer));
}
