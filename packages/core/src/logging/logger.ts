/**
 * Shared structured logger with automatic credential/token redaction.
 *
 * Platform-neutral (zero Node/DOM/RN dependencies) so `packages/core`,
 * `apps/desktop`, `apps/mobile`, and `apps/agent-bridge` share one logging
 * contract while attaching platform-specific sinks (console, Tauri file log,
 * MCP stderr, etc.).
 */

export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

export type ActiveLogLevel = Exclude<LogLevel, "silent">;

export interface LogEntry {
  timestamp: string;
  level: ActiveLogLevel;
  scope: string;
  message: string;
  meta?: Record<string, unknown>;
}

export type LogSink = (entry: LogEntry) => void;

export interface Logger {
  readonly scope: string;
  debug: (message: string, meta?: Record<string, unknown>) => void;
  info: (message: string, meta?: Record<string, unknown>) => void;
  warn: (message: string, meta?: Record<string, unknown>) => void;
  error: (message: string, meta?: Record<string, unknown>) => void;
}

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

const URL_CREDENTIALS_RE = /([a-z][a-z0-9+.-]*:\/\/)[^/\s@]+@/gi;
const BEARER_TOKEN_RE = /(\bBearer\s+)[A-Za-z0-9._~+/=-]+/gi;
const BASIC_TOKEN_RE = /(\bBasic\s+)[A-Za-z0-9+/=]+/gi;
const SENSITIVE_KEY_RE =
  /pass(word|phrase)?|secret|token|auth(orization)?|cookie|api[-_]?key|private[-_]?key|credential/i;

const MAX_META_DEPTH = 4;
const MAX_STRING_LEN = 500;

/**
 * Redact embedded URL credentials and Authorization tokens from free-form text.
 */
export function redactLogText(text: string): string {
  return text
    .replace(URL_CREDENTIALS_RE, "$1")
    .replace(BEARER_TOKEN_RE, "$1[REDACTED]")
    .replace(BASIC_TOKEN_RE, "$1[REDACTED]");
}

/**
 * Format an unknown thrown value into a redacted, concise string.
 */
export function formatLogError(err: unknown): string {
  if (err instanceof Error) {
    const base = err.name && err.name !== "Error" ? `${err.name}: ${err.message}` : err.message;
    return redactLogText(base || String(err));
  }
  return redactLogText(String(err));
}

function sanitizeValue(
  value: unknown,
  depth: number,
  seen: WeakSet<object>,
): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    const clean = redactLogText(value);
    return clean.length > MAX_STRING_LEN
      ? `${clean.slice(0, MAX_STRING_LEN)}...[truncated]`
      : clean;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Error) return formatLogError(value);
  if (typeof value !== "object") return String(value);

  if (seen.has(value)) return "[Circular]";
  if (depth >= MAX_META_DEPTH) return "[MaxDepth]";
  seen.add(value);

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_RE.test(key)) {
      out[key] = "[REDACTED]";
    } else {
      out[key] = sanitizeValue(v, depth + 1, seen);
    }
  }
  return out;
}

/**
 * Deep-clone and redact metadata objects so secrets never reach sinks.
 */
export function sanitizeLogMeta(
  meta?: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const entries = Object.entries(meta);
  if (entries.length === 0) return undefined;
  const seen = new WeakSet<object>();
  return sanitizeValue(meta, 0, seen) as Record<string, unknown>;
}

/**
 * Parse a level string (e.g. from env `TODO_LOG_LEVEL`), returning `fallback`
 * when unset or unrecognized.
 */
export function parseLogLevel(
  raw: string | undefined | null,
  fallback: LogLevel = "info",
): LogLevel {
  if (!raw) return fallback;
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === "debug" ||
    normalized === "info" ||
    normalized === "warn" ||
    normalized === "error" ||
    normalized === "silent"
  ) {
    return normalized;
  }
  return fallback;
}

/**
 * Format a `LogEntry` into the canonical single-line representation:
 * `[ISO-8601] [LEVEL] [scope] message {metaJson}`
 */
export function formatLogLine(entry: LogEntry): string {
  const tag = entry.level.toUpperCase().padEnd(5, " ");
  const base = `[${entry.timestamp}] [${tag.trim()}] [${entry.scope}] ${entry.message}`;
  if (!entry.meta || Object.keys(entry.meta).length === 0) {
    return base;
  }
  try {
    return `${base} ${JSON.stringify(entry.meta)}`;
  } catch {
    return base;
  }
}

export function createConsoleSink(): LogSink {
  return (entry) => {
    const line = formatLogLine(entry);
    const target = globalThis.console;
    if (!target) return;
    if (entry.level === "error" && typeof target.error === "function") {
      target.error(line);
    } else if (entry.level === "warn" && typeof target.warn === "function") {
      target.warn(line);
    } else if (entry.level === "debug" && typeof target.debug === "function") {
      target.debug(line);
    } else if (typeof target.info === "function") {
      target.info(line);
    } else if (typeof target.log === "function") {
      target.log(line);
    }
  };
}

let activeLevel: LogLevel = "info";
let activeSink: LogSink = createConsoleSink();

export function getLogLevel(): LogLevel {
  return activeLevel;
}

export function setLogLevel(level: LogLevel): void {
  activeLevel = level;
}

export function setLogSink(sink: LogSink): void {
  activeSink = sink;
}

export function configureLogger(options: {
  level?: LogLevel;
  sink?: LogSink;
}): void {
  if (options.level !== undefined) activeLevel = options.level;
  if (options.sink !== undefined) activeSink = options.sink;
}

export function resetLogger(): void {
  activeLevel = "info";
  activeSink = createConsoleSink();
}

function emit(
  level: ActiveLogLevel,
  scope: string,
  message: string,
  meta?: Record<string, unknown>,
): void {
  if (LEVEL_RANK[level] < LEVEL_RANK[activeLevel]) return;
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    scope,
    message: redactLogText(message),
    meta: sanitizeLogMeta(meta),
  };
  try {
    activeSink(entry);
  } catch {
    // Logging must never crash business logic.
  }
}

export function createLogger(scope: string): Logger {
  const cleanScope = scope.trim() || "app";
  return {
    scope: cleanScope,
    debug: (message, meta) => emit("debug", cleanScope, message, meta),
    info: (message, meta) => emit("info", cleanScope, message, meta),
    warn: (message, meta) => emit("warn", cleanScope, message, meta),
    error: (message, meta) => emit("error", cleanScope, message, meta),
  };
}

// Persist only operational fields. In particular, exceptions can include a full
// WebDAV response, request URL, task text or the user's home directory.
const diagnosticNumbers = new Set([
  "remoteAdded", "remoteUpdated", "remoteDeleted", "localKept", "versionTies",
  "scheduledCount", "canceledCount", "failedCount", "skippedCount", "taskRef", "retentionDays",
  "durationMs", "count", "taskCount", "listCount", "groupCount", "remoteChars",
  "attempt", "status", "line", "col", "lagMs", "bytes", "osVersion", "viewCount", "pssKb", "rssKb",
]);
const diagnosticFlags = new Set(["uploaded", "notModified", "encrypted", "fatal", "isFatal"]);
const diagnosticLabels: Record<string, RegExp> = {
  format: /^(json|csv)$/,
  operationId: /^[a-z0-9]{1,14}-[a-z0-9]{1,8}$/i,
  syncId: /^[a-z0-9]{1,14}-[a-z0-9]{1,8}$/i,
  stage: /^[a-z][a-zA-Z.-]{0,32}$/,
  mode: /^[a-z-]{1,20}$/,
  platform: /^(android|ios|windows|macos|linux|web|win32|darwin)$/i,
  version: /^[0-9][\w.+-]{0,40}$/,
  osVersion: /^[0-9][\d.]{0,20}$/,
};

function diagnosticError(value: string): string {
  const known = value.match(/\b(?:TypeError|RangeError|SyntaxError|ReferenceError|AbortError|TimeoutError|OutOfMemoryError|ENOSPC|EACCES|ENOENT|EIO|ECONNRESET|ETIMEDOUT|HTTP[ :]+\d{3})\b/i);
  if (known) return known[0];
  if (/timed? ?out|超时/i.test(value)) return "timeout";
  if (/network|网络|fetch failed/i.test(value)) return "network";
  return "error";
}

/** Static event names only. No arbitrary strings or nested objects in support files. */
export function formatDiagnosticLine(entry: LogEntry, includeHeader = true): string {
  const meta: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry.meta ?? {})) {
    if (typeof value === "number" && Number.isFinite(value) && diagnosticNumbers.has(key)) {
      meta[key] = value;
    } else if (typeof value === "boolean" && diagnosticFlags.has(key)) {
      meta[key] = value;
    } else if (typeof value === "string") {
      if (key === "error" || key === "reason") meta[key] = diagnosticError(value);
      else if (key === "stack") {
        const positions = value.match(/(?:\.js|\.tsx?|\.bundle|<anonymous>):\d+:\d+/g);
        if (positions) meta.stack = positions.slice(0, 8);
      } else if (Object.prototype.hasOwnProperty.call(diagnosticLabels, key) && diagnosticLabels[key].test(value)) {
        meta[key] = value;
      }
    }
  }
  const scope = /^[a-z][\w.-]{0,60}$/i.test(entry.scope) ? entry.scope : "app";
  const message = redactLogText(entry.message).replace(/\S*:\/\/\S+/g, "[url]")
    .replace(/[\r\n\u2028\u2029]/g, " ").slice(0, MAX_STRING_LEN);
  if (!includeHeader) return Object.keys(meta).length ? `${message} ${JSON.stringify(meta)}` : message;
  return formatLogLine({ ...entry, scope, message, meta });
}
