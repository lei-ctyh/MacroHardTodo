# Implement: Mobile Development Build migration

> Start only after `python ./.trellis/scripts/task.py start 11-30-dev-build-migration`.

## Step 1 — Dependency & CNG

- [ ] `cd apps/mobile && npx expo install expo-dev-client` (SDK-matched).
- [ ] Add `android/` and `ios/` to the mobile `.gitignore` (CNG; do not commit generated native projects).
- [ ] Run `npx expo prebuild --platform android --no-install` locally; confirm the `android/` project is generated without errors.
- [ ] Run `npx expo-doctor` (optional) and fix any reported native config issue.

Validation: `npx expo prebuild --platform android --clean --no-install` succeeds; `git status` shows the native dirs ignored.

## Step 2 — Android CI build

- [ ] Add `.github/workflows/mobile-build.yml` with a manually triggered `android` job (Node 20, Java 17, mobile `npm ci`, prebuild, `./gradlew assembleDebug`, upload `app-debug.apk`).
- [ ] Push and run the workflow (`gh workflow run mobile-build.yml`).
- [ ] Download the artifact and install it on the Android device.
- [ ] Start `npx expo start --dev-client --tunnel`; open the dev client and confirm the app loads.
- [ ] Smoke: My Day, backgrounds, group drag, reminder permission.

## Step 3 — iOS build & free signing

- [ ] Add the `ios` job (macOS, prebuild, `pod install`, unsigned `xcodebuild`, package `.ipa`, upload artifact).
- [ ] Run it and inspect `xcodebuild -list` output; pin the workspace/scheme in the workflow.
- [ ] Download the unsigned IPA; sign/install with Sideloadly or AltStore using a free Apple ID (Windows).
- [ ] Connect to Metro and smoke the app.
- [ ] If free signing is blocked, record the exact blocker in the task notes; do not claim success.

## Step 4 — Docs

- [ ] Add a short section to the README (or `docs/mobile-dev-build.md`): how to build artifacts, install Android APK, sign iOS IPA, start Metro with `--dev-client`, and the 7-day limitation.
- [ ] Note that JS-only work can still use Expo Go.

## Gate — verification

- [ ] Both CI artifacts exist.
- [ ] Android dev client installed and loads the app.
- [ ] iOS dev client installed via free signing (or documented blocker).
- [ ] `npx vitest run`, desktop `tsc`/build, mobile `typecheck` pass.

## Step 5 — Commit & finish

- [ ] Commit the dependency, gitignore, workflow, and docs.
- [ ] Preserve generated native dirs as untracked/ignored.
- [ ] `/trellis:finish-work` after the parent task is done (or after 3.1 if the parent plans to continue with 3.2).

## Rollback

- Remove `expo-dev-client`, restore `.gitignore`, delete the generated `android/`/`ios/` dirs and the workflow; Expo Go development is unaffected.
