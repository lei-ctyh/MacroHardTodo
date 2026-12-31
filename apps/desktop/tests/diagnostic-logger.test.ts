import { afterEach, expect, it, vi } from "vitest";
import { createLogger, resetLogger } from "@macrohard-todo/core";
import { initDesktopLogger } from "../src/adapter/logger";
import { api } from "../src/adapter/api";

vi.mock("../src/adapter/api", () => ({ api: { logWrite: vi.fn(async () => {}) } }));

afterEach(() => {
  resetLogger();
  vi.restoreAllMocks();
});

it("[D-DESKTOP-01] forwards operational info and only safe metadata to the desktop log", () => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  initDesktopLogger();
  initDesktopLogger();
  const logger = createLogger("core.sync");
  logger.info("Sync finished", { taskCount: 5000, title: "private", error: "HTTP 403 private" });
  expect(api.logWrite).toHaveBeenCalledTimes(2);
  expect(api.logWrite).toHaveBeenLastCalledWith("info", "core.sync", expect.stringContaining("5000"));
  expect(JSON.stringify(vi.mocked(api.logWrite).mock.calls)).not.toContain("private");
});

it("[D-DESKTOP-02] separates desktop failures and limits repeated widget errors", async () => {
  const { configureLogger, formatDiagnosticLine } = await import("@macrohard-todo/core");
  const { reportFailure } = await import("../src/adapter/diagnostics");
  const lines: string[] = [];
  configureLogger({ sink: entry => lines.push(formatDiagnosticLine(entry)) });
  const error = new Error("EACCES private task");
  reportFailure.widgetState(error);
  reportFailure.widgetState(error);
  reportFailure.notification(error);
  reportFailure.updateDownload(error);
  expect(lines).toHaveLength(3);
  expect(lines[0]).toContain("Widget state delivery failed");
  expect(lines[1]).toContain("Notification dispatch failed");
  expect(lines[2]).toContain("Update download failed");
  expect(lines.every(line => line.includes("EACCES") && !line.includes("private"))).toBe(true);
});
