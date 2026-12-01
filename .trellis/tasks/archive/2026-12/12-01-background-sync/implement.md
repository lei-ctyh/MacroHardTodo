# Implement: Mobile background sync

> Start only after `python ./.trellis/scripts/task.py start 12-01-background-sync`.

## Step 1 — Dependencies & config

- [ ] `cd apps/mobile && npx expo install expo-background-task expo-task-manager`.
- [ ] Add `"expo-background-task"` to the `plugins` array in `apps/mobile/app.config.ts`.
- [ ] Confirm the plugin adds the iOS `processing` background mode (check `Info.plist` in a CI-built IPA).

## Step 2 — Task module

- [ ] Create `apps/mobile/src/sync/backgroundSync.ts` per design.md:
  - `BACKGROUND_SYNC_TASK` constant
  - module-scope `TaskManager.defineTask`
  - `syncBackgroundRegistration(hasWebdav)`
- [ ] Return `BackgroundTask.BackgroundTaskResult` values; never throw out of the task.

## Step 3 — Registration

- [ ] Import the module in `apps/mobile/app/_layout.tsx`.
- [ ] When ready, call `syncBackgroundRegistration(Boolean(webdavUrl && webdavUser))`
      and again when those settings change; swallow errors.
- [ ] Ensure the call does not block rendering.

## Step 4 — Validation

- [ ] `npm --prefix apps/mobile run typecheck`.
- [ ] `npx expo prebuild --platform android --no-install --clean` succeeds.
- [ ] Optional dev-only trigger: guard `BackgroundTask.triggerTaskWorkerForTestingAsync()`
      behind `__DEV__` for a manual smoke test.
- [ ] `npx vitest run`, desktop `tsc --noEmit` / `npm run build`.

## Step 5 — Rebuild native artifacts

- [ ] `gh workflow run mobile-build.yml -f platform=both` (new dev clients).
- [ ] `gh workflow run mobile-release.yml -f platform=both` (new release packages).
- [ ] Download, sign, and install the new iOS dev client (free account).

## Step 6 — Device verification

- [ ] Android: WebDAV configured; background the app; wait or trigger; confirm a
      desktop-side change appears in the phone DB.
- [ ] iOS: same, but treat the run as opportunistic; confirm the task is registered and
      runs when the system schedules it. Force-quit disables it (document).
- [ ] Verify foreground sync still works and no concurrent sync occurs.

## Step 7 — Docs & wrap-up

- [ ] Add a short background-sync section to `docs/mobile-dev-build.md` or the mobile spec:
      platform behavior, force-quit caveat, battery-optimization note.
- [ ] Commit and run `/trellis:finish-work` for the child; update the Phase 3 parent.

## Rollback

- Remove the module import/registration and the plugin, uninstall the dependencies, and
  rebuild; foreground sync is unaffected.
