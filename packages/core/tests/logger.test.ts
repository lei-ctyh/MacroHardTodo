import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  configureLogger,
  createLogger,
  formatLogError,
  formatDiagnosticLine,
  formatLogLine,
  getLogLevel,
  parseLogLevel,
  redactLogText,
  resetLogger,
  sanitizeLogMeta,
  setLogLevel,
  setLogSink,
  type LogEntry,
} from "@macrohard-todo/core";

describe("core structured logger", () => {
  beforeEach(() => {
    resetLogger();
  });

  afterEach(() => {
    resetLogger();
    vi.restoreAllMocks();
  });

  it("filters entries below active log level and supports silent mode", () => {
    const captured: LogEntry[] = [];
    configureLogger({ level: "warn", sink: (entry) => captured.push(entry) });

    const log = createLogger("sync.webdav");
    log.debug("debug ignored");
    log.info("info ignored");
    log.warn("slow response", { status: 429 });
    log.error("upload failed", { status: 500 });

    expect(captured).toHaveLength(2);
    expect(captured[0].level).toBe("warn");
    expect(captured[0].scope).toBe("sync.webdav");
    expect(captured[1].level).toBe("error");

    setLogLevel("silent");
    expect(getLogLevel()).toBe("silent");
    log.error("suppressed");
    expect(captured).toHaveLength(2);
  });

  it("redacts embedded URL credentials and Bearer/Basic tokens in text", () => {
    expect(
      redactLogText("GET https://alice:s3cr3t@dav.jianguoyun.com/dav/todo/data.json failed"),
    ).toBe("GET https://dav.jianguoyun.com/dav/todo/data.json failed");

    expect(
      redactLogText("Header Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abc.def"),
    ).toBe("Header Authorization: Bearer [REDACTED]");

    expect(redactLogText("Header Authorization: Basic dXNlcjpwYXNz")).toBe(
      "Header Authorization: Basic [REDACTED]",
    );
  });

  it("recursively redacts sensitive metadata keys and handles circular objects", () => {
    const circular: Record<string, unknown> = {
      url: "https://bob:pw123@example.com/dav",
      password: "raw-password",
      nested: {
        accessToken: "tok-123",
        passphrase: "my-e2e-passphrase",
        safeCount: 42,
      },
    };
    circular.self = circular;

    const clean = sanitizeLogMeta(circular);
    expect(clean?.url).toBe("https://example.com/dav");
    expect(clean?.password).toBe("[REDACTED]");
    expect((clean?.nested as Record<string, unknown>).accessToken).toBe("[REDACTED]");
    expect((clean?.nested as Record<string, unknown>).passphrase).toBe("[REDACTED]");
    expect((clean?.nested as Record<string, unknown>).safeCount).toBe(42);
    expect(clean?.self).toBe("[Circular]");
  });

  it("truncates overly long string values and sanitizes Error objects", () => {
    const long = "x".repeat(600);
    const meta = sanitizeLogMeta({
      long,
      err: new TypeError("Failed to fetch https://user:secret@dav.example.com/"),
    });
    expect(String(meta?.long)).toContain("...[truncated]");
    expect(meta?.err).toBe("TypeError: Failed to fetch https://dav.example.com/");
    expect(formatLogError("plain https://u:p@host/x")).toBe("plain https://host/x");
  });

  it("never throws when sink fails", () => {
    setLogSink(() => {
      throw new Error("disk full");
    });
    const log = createLogger("storage");
    expect(() => log.error("write failed")).not.toThrow();
  });

  it("formats canonical single-line log entries and parses log levels safely", () => {
    const line = formatLogLine({
      timestamp: "2026-12-07T03:00:00.000Z",
      level: "warn",
      scope: "desktop.tray",
      message: "tray unavailable",
      meta: { retries: 1 },
    });
    expect(line).toBe(
      '[2026-12-07T03:00:00.000Z] [WARN] [desktop.tray] tray unavailable {"retries":1}',
    );

    expect(parseLogLevel("DEBUG")).toBe("debug");
    expect(parseLogLevel("silent")).toBe("silent");
    expect(parseLogLevel("verbose", "warn")).toBe("warn");
    expect(parseLogLevel(undefined, "error")).toBe("error");
  });
});

describe("support file privacy", () => {
  const entry: LogEntry = {
    level: "info", timestamp: "2026-12-31T00:00:00.000Z", scope: "core.sync",
    message: "Sync stage",
  };
  it("retains operational data but omits content, arbitrary strings and error payloads", () => {
    const safe = { syncId: "abc-1", stage: "merge", mode: "active", durationMs: 18, encrypted: false, taskCount: 5000 };
    const line = formatDiagnosticLine({ ...entry, meta: {
      ...safe, title: "private", url: "https://private", nested: { token: "private" },
      error: "TypeError: private", stack: "at private (file:///private/main.bundle:25:7)",
      version: "private", toString: "private", status: NaN,
    } });
    expect(line).toContain("[INFO] [core.sync] Sync stage");
    expect(JSON.parse(line.slice(line.indexOf("{")))).toEqual({ ...safe, error: "TypeError", stack: [".bundle:25:7"] });
    expect(line).not.toContain("private");
  });
  it("keeps one record per line even when a message includes a URL or newline", () => {
    expect(formatDiagnosticLine({ ...entry, scope: "bad\nscope", message: "GET https://secret/?id=1\nfailed" }))
      .toContain("[app] GET [url] failed");
    expect(formatDiagnosticLine(entry, false)).toBe("Sync stage");
  });
  it.each([["HTTP 403 response", "HTTP 403"], ["连接超时", "timeout"], ["Network error", "network"], ["private", "error"]])(
    "classifies %s without recording its body", (reason, expected) => {
      expect(formatDiagnosticLine({ ...entry, meta: { reason, stack: "private" } }, false))
        .toBe(`Sync stage {"reason":"${expected}"}`);
    },
  );
});
