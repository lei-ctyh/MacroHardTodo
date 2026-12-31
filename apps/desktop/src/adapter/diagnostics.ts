import { createLogger, formatLogError } from "@macrohard-todo/core";

// Each callback is shared by all instances. Repeated broadcasts to a closed
// widget must not evict the rest of the incident from the rotating log.
function failure(scope: string, message: string) {
  const log = createLogger(scope);
  let last = -Infinity;
  return (error: unknown) => {
    const now = Date.now();
    if (now >= last && now - last < 60_000) return;
    last = now;
    log.warn(/* fixed-events */ message, { error: formatLogError(error) });
  };
}

export const reportFailure = {
  widgetOpen: failure("desktop.widget", "Widget open failed"),
  widgetClose: failure("desktop.widget", "Widget close failed"),
  widgetState: failure("desktop.widget", "Widget state delivery failed"),
  widgetOptions: failure("desktop.widget", "Widget options failed"),
  widgetLoad: failure("desktop.widget", "Widget initial load failed"),
  widgetAction: failure("desktop.widget", "Widget action delivery failed"),
  widgetListen: failure("desktop.widget", "Widget subscription failed"),
  mainWindow: failure("desktop.widget", "Main window activation failed"),
  badge: failure("desktop.notifications", "Badge update failed"),
  notification: failure("desktop.notifications", "Notification dispatch failed"),
  permission: failure("desktop.notifications", "Permission query failed"),
  updateCheck: failure("desktop.updater", "Manual update check failed"),
  updateDownload: failure("desktop.updater", "Update download failed"),
  progress: failure("desktop.updater", "Update progress subscription failed"),
  migrationLink: failure("desktop.migration", "Migration browser launch failed"),
};
