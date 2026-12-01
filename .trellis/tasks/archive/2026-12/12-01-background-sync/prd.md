# PRD: Mobile background sync

## Goal

Keep the WebDAV data fresh while the app is closed. Android uses WorkManager
(approximately every 15 minutes); iOS uses BGTaskScheduler (opportunistic, no guarantee).
No UI or sync-format changes.

## Requirements

1. **Registration**
   - Register a background task on app launch when WebDAV is configured
     (`webdavUrl` + `webdavUser`).
   - Unregister it when WebDAV settings are cleared.
   - Registration must be idempotent across launches.

2. **Task behavior**
   - Ensure the store is initialized (load the local DB) before syncing.
   - Skip when there is no WebDAV config or a sync is already running.
   - Call the existing `syncNow()` and report success/failure to the OS.
   - Never surface UI, alerts, or toasts from the background task.

3. **Platform behavior**
   - Android: `expo-background-task` / WorkManager, minimum interval 15 minutes.
   - iOS: BGTaskScheduler with the `processing` background mode; the system decides
     when (and whether) it runs. Force-quitting the app stops background execution.
   - Foreground and background sync must not run concurrently.

4. **Builds**
   - Add the required native module and config plugin; rebuild the dev client and
     release artifacts.
   - Free-account iOS signing remains supported (no App Groups/push requirements added).

## Acceptance Criteria

- [ ] Task is defined at module scope and registered when WebDAV is configured.
- [ ] `BackgroundTask.getStatusAsync()` reports available/registered on Android and iOS dev builds.
- [ ] A background run updates the local DB from WebDAV without opening the app
      (Android verified by waiting/triggering; iOS documented as opportunistic).
- [ ] Foreground sync behavior is unchanged; no duplicate concurrent sync.
- [ ] `npx vitest run`, desktop `tsc`/build, mobile `typecheck` pass.
- [ ] New dev-client and release artifacts build successfully.
- [ ] iOS limitations documented (force-quit, opportunity scheduling).

## Constraints

- No encryption changes (feature remains hidden).
- No new settings UI; automatic registration only.
- No sync-format or DB migration changes.

## Out of scope

- Push-triggered sync (WebDAV has no push channel).
- Widgets.
- Guaranteeing an exact iOS refresh time.
