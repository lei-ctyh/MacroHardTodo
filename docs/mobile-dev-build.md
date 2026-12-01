# Mobile Development Build (dev client)

The mobile app normally runs in **Expo Go**. Native modules that Expo Go cannot load
(encryption, background tasks, widgets) require a **Development Build**: your own app
binary with the native dependencies compiled in. JS changes still hot-reload through Metro.

These builds are produced by GitHub Actions and installed manually. No paid Apple
Developer account and no Mac are required.

## Release builds

Standalone release artifacts bundle the JS and need no Metro at runtime:

```bash
gh workflow run mobile-release.yml -f platform=both
```

- **Android**: `app-release.apk`. The generated Gradle config signs release builds with
  the debug keystore, which is fine for personal testing; generate a real keystore
  before distributing.
- **iOS**: `MacroHardTodo-release-unsigned.ipa`. Free-account sideloading applies the
  same 7-day limit; TestFlight/App Store require a paid Apple Developer account.
- Release builds keep ATS strict, so configure WebDAV over `https://`.

## Background sync

- Registers automatically once WebDAV is configured; it unregisters when the
  settings are cleared.
- Android uses WorkManager with a 15-minute minimum interval; iOS uses
  BGTaskScheduler, which is opportunistic (the system decides when it runs).
- Force-quitting the app disables iOS background execution until it is reopened;
  OEM battery managers may delay Android runs.
- Adding or changing this native module requires rebuilding the dev client and
  release artifacts (`mobile-build.yml` / `mobile-release.yml`).
- The dev-only trigger (`__DEV__`) uses a private iOS API and may return no result
  on newer iOS versions; `status=available, registered=true` is the reliable
  registration signal. For a forceful test, use an Android device (WorkManager)
  or wait for the system schedule on iOS.

## Build the artifacts

```bash
gh workflow run mobile-build.yml --ref master
gh run list --workflow mobile-build.yml --limit 1
```

When the run finishes, download the artifact for your platform:

```bash
# Android debug APK
gh run download <run-id> -n macrohard-todo-android-dev-client

# iOS unsigned IPA
gh run download <run-id> -n macrohard-todo-ios-unsigned
```

The workflow runs `expo prebuild` (CNG, native projects are not committed), then:

- Android: `./gradlew assembleDebug` on ubuntu with Java 17
- iOS: unsigned `xcodebuild` on macOS, packaged as `Payload/*.app` → `.ipa`

## Android

1. Install the APK on the device (USB: `adb install app-debug.apk`, or copy it over).
2. Start Metro with the dev-client flag:

   ```bash
   npm run mobile:dev        # Expo HTTPS tunnel + expo start --dev-client
   # or: cd apps/mobile && npx expo start --dev-client --tunnel
   ```

3. Open **MacroHard Todo** (the dev client) on the phone and connect to the dev server
   from the launcher, or scan the QR code. LAN works when both devices share a subnet;
   `--tunnel` is the most reliable option.

## iOS (free Apple account, no Mac)

The iOS artifact is **unsigned**; it cannot be installed as-is.

1. On Windows, install iTunes/iCloud drivers, then [Sideloadly](https://sideloadly.io/)
   (or AltStore + AltServer).
2. Connect the iPhone and drag the `.ipa` into Sideloadly.
3. Sign in with a **free Apple ID**. The app is signed for **7 days**.
4. On the phone: Settings → General → VPN & Device Management → trust the developer profile.
5. Start Metro with `npx expo start --dev-client --tunnel` and open the app.

Free-account limits:

- The signature expires after **7 days**; re-sign and reinstall to keep using it.
- At most **3 apps** and 10 app IDs per account.
- **App Groups and push notifications are not available** with a free account.
  Widgets that share data through App Groups therefore require the paid program.

## Expo Go still works

The dev client is additive. JS-only work (UI, sync, backgrounds, group drag) can keep
using Expo Go via `npm run mobile:start`. Use the dev client when testing native modules.

## Troubleshooting

- **Dev client cannot reach Metro**: `npm run mobile:dev` starts Expo's HTTPS tunnel;
  keep it running and enter the printed `https://...expo.app` URL in the launcher.
  On the same network, `npm run mobile:start -- --dev-client` also works over LAN.
- **iOS ATS**: dev-client and release builds both keep ATS strict. Use the HTTPS
  tunnel (or a LAN host allowed by `NSAllowsLocalNetworking`); plain HTTP dev
  servers are blocked.
- **Android build fails on NDK/licenses**: the CI runner has the Android SDK; inspect the
  Gradle log and pin the required NDK version in the prebuild config if it appears.
- **iOS build fails**: inspect the `xcodebuild -list` output in the CI log; the workflow
  picks the first scheme from the generated workspace.
- **After changing native dependencies**: rebuild the dev client; JS-only changes do not
  need a rebuild.
