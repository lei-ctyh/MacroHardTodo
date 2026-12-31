import { createLogger } from "@macrohard-todo/core";

const log = createLogger("mobile.runtime");
const screens = new Set(["add", "list", "search", "settings", "sync", "task", "widget-action"]);
let screen = "unknown";

/** Only retain a known top-level route, never parameters, IDs or search text. */
export function recordScreen(segment?: string): void {
  const next = !segment ? "home" : screens.has(segment) ? segment : "other";
  if (screen === next) return;
  screen = next;
  log.info("Screen changed", { stage: screen });
}

export function currentScreen(): string {
  return screen;
}
