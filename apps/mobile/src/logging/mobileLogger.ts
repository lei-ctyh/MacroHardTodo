import Constants from "expo-constants";
import { Directory, File, Paths } from "expo-file-system";
import { AppState, NativeModules, Platform } from "react-native";
import {
  configureLogger,
  createConsoleSink,
  createLogger,
  formatDiagnosticLine,
  type LogEntry,
} from "@macrohard-todo/core";
import { currentScreen } from "./navigation";
import { createLogQueue } from "./logQueue";
import { exitHistoryLines } from "./exitHistory";

const runtime = createLogger("mobile.runtime");
const fallback = createConsoleSink();
const logs = new Directory(Paths.document, "logs");
const current = () => new File(logs, "app.log");
const previous = () => new File(logs, "app.log.1");
const crash = new File(Paths.document, "last-js-crash.log");
function writeFailure() {
  // Never send a sink failure back into the same queue.
  fallback({ timestamp: new Date().toISOString(), level: "warn", scope: "mobile.runtime", message: "Diagnostic file unavailable" });
}
const queue = createLogQueue({
  size: () => {
    if (!logs.exists) logs.create({ idempotent: true });
    const file = current();
    return file.exists ? file.size : 0;
  },
  rotate: () => current().move(previous(), { overwrite: true }),
  append: (line) => {
    const file = current();
    return file.write(line, { append: file.exists });
  },
  read: async () => {
    const parts = [];
    for (const file of [previous(), current()]) {
      if (file.exists) parts.push(await file.text());
    }
    return parts.join("");
  },
}, writeFailure);

export const flushMobileLogs = queue.flush;

function environment() {
  return {
    version: Constants.expoConfig?.version,
    platform: Platform.OS,
    osVersion: String(Platform.Version),
  };
}

export async function prepareDiagnosticExport() {
  const exits = Platform.OS === "android" ? await exitHistoryLines(NativeModules.TodoWidgetBridge) : [];
  const content = await queue.read();
  if (!content && !exits.length) throw new Error("No diagnostics available");
  const file = new File(Paths.cache, "macrohard-todo-diagnostics.txt");
  const header = formatDiagnosticLine({
    timestamp: new Date().toISOString(), level: "info", scope: "mobile.runtime",
    message: "Diagnostic export", meta: environment(),
  });
  await file.write([header, ...exits, content].join("\n"));
  return file.uri;
}

type Handler = (error: Error, fatal?: boolean) => void;
const host = globalThis as typeof globalThis & {
  ErrorUtils?: { getGlobalHandler(): Handler; setGlobalHandler(handler: Handler): void };
};

function recordException(error: Error, fatal = false) {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(), level: "error", scope: "mobile.runtime",
    message: fatal ? "Fatal JS exception" : "Unhandled JS exception",
    meta: { stage: currentScreen(), error: error?.name, stack: error?.stack },
  };
  const line = formatDiagnosticLine(entry);
  // The default fatal handler may terminate the process before async work runs.
  if (fatal) crash.writeSync(line);
  else queue.append(line);
}

function init() {
  configureLogger({
    level: __DEV__ ? "debug" : "info",
    sink: (entry) => {
      if (entry.level !== "debug") queue.append(formatDiagnosticLine(entry));
      if (__DEV__) fallback(entry);
    },
  });
  try {
    if (crash.exists) {
      const line = crash.textSync();
      queue.append(line, () => {
        if (crash.exists && crash.textSync() === line) crash.delete();
      });
    }
  } catch { writeFailure(); }
  const prior = host.ErrorUtils?.getGlobalHandler();
  if (prior) host.ErrorUtils?.setGlobalHandler((error, fatal) => {
    try { recordException(error, fatal); } catch { writeFailure(); }
    finally { prior(error, fatal); }
  });
  runtime.info("App started", environment());
  let timer: ReturnType<typeof setInterval> | undefined;
  function monitor(active: boolean) {
    if (timer) clearInterval(timer);
    if (!active) return;
    let last = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      const delay = Math.round(now - last - 1000);
      last = now;
      if (delay >= 500 && AppState.currentState === "active") {
        runtime.warn("JS event loop delayed", { stage: currentScreen(), durationMs: delay });
      }
    }, 1000);
  }
  monitor(AppState.currentState === "active");
  AppState.addEventListener("change", (state) => {
    monitor(state === "active");
    if (state === "active" || state === "background") {
      runtime.info("App state changed", { mode: state, stage: currentScreen() });
    }
  });
}

if (Platform.OS === "android" || Platform.OS === "ios") init();
