# PRD: Mobile Local Notifications & App Badge (Step 2.3)

## Goal
Implement local scheduled task reminders and configurable app icon badge counts on mobile (`apps/mobile`) using `expo-notifications`, backed by testable pure logic in `packages/core`.

## Requirements
1. **Local Scheduled Reminders**:
   - Schedule notifications for active, incomplete tasks with `reminderAt > now` when `settings.reminderEnabled` is `true`.
   - Respect iOS 64-notification limit by capping scheduled reminders to the earliest 60 upcoming tasks.
   - Use deterministic notification IDs (`task:<taskId>`) and idempotently reconcile (schedule/update/cancel) whenever `db` saves, syncs, switches language, or returns to foreground.
   - Configure foreground presentation (`shouldShowBanner`, `shouldShowList`, `shouldPlaySound`) and Android `reminders` notification channel.
2. **Tap-to-Open Deep Link**:
   - Tapping a reminder notification navigates directly to `/task/<taskId>` (both warm foreground/background and cold start), validating the task still exists.
3. **App Icon Badge**:
   - Device-local setting `settings.appBadgeMode: "off" | "myday" | "overdue_and_today"` (default `"myday"`).
   - Automatically sync native app badge count on every DB change, foreground resume, and setting change.
4. **Notification Settings & Permission UX**:
   - Request notification permissions gracefully when enabling reminders or scheduling a reminder; guide to OS Settings if denied.
   - Surface notification permission status and add `/settings/badge` selection screen with full EN/ZH localization.
