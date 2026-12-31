import {
  configureLogger,
  createConsoleSink,
  createLogger,
  formatLogError,
  formatDiagnosticLine,
} from "@macrohard-todo/core";
import { api } from "./api";

let initialized = false;

export function initDesktopLogger(): void {
  if (initialized) return;
  initialized = true;

  const consoleSink = createConsoleSink();
  const isDev = Boolean(import.meta.env?.DEV);

  configureLogger({
    level: isDev ? "debug" : "info",
    sink: (entry) => {
      if (isDev) consoleSink(entry);
      if (entry.level !== "debug") {
        void api
          .logWrite(entry.level, entry.scope, formatDiagnosticLine(entry, false))
          .catch(() => {
            /* Browser preview mode without Tauri IPC */
          });
      }
    },
  });

  createLogger("desktop.runtime").info("Desktop logger initialized");

  if (typeof window !== "undefined") {
    const runtimeLog = createLogger("desktop.runtime");
    window.addEventListener("error", (event) => {
      runtimeLog.error("Uncaught window error", {
        message: event.message,
        source: event.filename,
        line: event.lineno,
        col: event.colno,
      });
    });
    window.addEventListener("unhandledrejection", (event) => {
      runtimeLog.error("Unhandled promise rejection", {
        reason: formatLogError(event.reason),
      });
    });
  }
}
