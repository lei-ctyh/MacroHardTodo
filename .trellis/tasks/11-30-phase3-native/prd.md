# PRD: Phase 3 — Mobile native capabilities

## Goal

Umbrella for the remaining mobile-native work that cannot run in Expo Go. This phase delivers a Development Build pipeline and background sync. Encryption and widgets are deferred.

## Scope map

| Child | Title | Status |
|---|---|---|
| 3.1 | Mobile Development Build migration | Planned (first) |
| 3.2 | Mobile background sync | Planned |

**Deferred / out of scope**

- End-to-end encryption: UI is hidden in both desktop and mobile sync dialogs; code and MHT1 format are retained for a later optimization.
- Widgets (Android AppWidget / iOS WidgetKit): postponed on both platforms (iOS would require a paid Apple Developer account for App Groups).
- Attachment upload/preview: already implemented and in use; only verify after the dev build.

## Requirements

1. Provide a repeatable Development Build for Android and iOS without a paid Apple account and without a Mac.
2. Keep the existing Expo Go workflow usable for JS-only changes while the dev clients exist.
3. Background sync must run on Android (WorkManager) and opportunistically on iOS (BGTaskScheduler); no real-time guarantee on iOS.
4. No user-data migration or breaking change to the sync format.
5. All existing features and tests must keep passing; desktop behavior stays unchanged.

## Constraints

- No Apple Developer Program purchase; iOS packaging must work through GitHub Actions + free signing (7-day provisioning) or remain on Expo Go.
- Android local build is optional: this machine has Java 21 but no Android SDK, so CI-built APKs are preferred unless the user installs the SDK.
- Encryption remains hidden; do not re-expose it in this phase.

## Cross-child acceptance

- [ ] Android dev client installed on a device and loads the app through Metro.
- [ ] iOS dev client build produced by CI and installable via free signing (7-day), or explicitly documented as blocked.
- [ ] Background sync runs on Android and is registered opportunistically on iOS.
- [ ] `npx vitest run`, desktop `tsc`/build, mobile `typecheck` pass; existing features have no regression.

## Out of scope

- App Store / TestFlight distribution.
- E2E encryption and widgets.
