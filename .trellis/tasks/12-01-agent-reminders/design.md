# Design: Reminder support

## New module

`tools/todo-agent/src/reminder.ts`:

```ts
export interface ReminderInput {
  reminderAt?: string | number;
  reminderInMinutes?: number;
  clearReminder?: boolean;
  timeZone?: string;
}

export interface ResolvedReminder {
  reminderAt: number | null;   // null = clear
  warnings: string[];
}

export function resolveReminder(
  input: ReminderInput,
  options: { now: number; timeZone?: string; reminderEnabled: boolean },
): ResolvedReminder;
```

Rules:

1. `clearReminder` wins → `{ reminderAt: null }`.
2. `reminderInMinutes` → `now + minutes * 60_000`; must be positive.
3. Numeric `reminderAt` (or a numeric string) → epoch; must be a safe integer.
4. String `reminderAt`:
   - ISO with `Z` or an offset (`/[zZ]$|[+-]\d{2}:?\d{2}$/`) → `Date.parse`.
   - `YYYY-MM-DD HH:mm` or `YYYY-MM-DDTHH:mm` without offset → require timezone.
   - Anything else → `INVALID_INPUT`.
5. Wall-clock conversion uses `TZDate` from `@date-fns/tz`:
   ```ts
   new TZDate(year, month - 1, day, hour, minute, 0, timeZone).getTime()
   ```
   Validate the zone with `Intl.DateTimeFormat(undefined, { timeZone })` first.
6. Reject `reminderAt <= now`.
7. Warnings:
   - `reminderAt - now < 20 * 60_000` → sync-latency warning.
   - `!reminderEnabled` → scheduling-disabled warning.

## Timezone config

- `BridgeConfig` gains `timeZone?: string` from `TODO_TIMEZONE`.
- CLI `--timezone` and MCP `timeZone` override it per call.
- Config validation only checks that the zone is a valid IANA name when provided; it does not require it (ISO/relative inputs work without it).

## Backend changes

- `CreateTaskInput` gains `reminderAt?: number`.
- `createTask` passes it through; `updateTask` already handles `reminderAt` via `TaskPatch` (`null` clears).
- Add a `warnings` channel to `MutationOutcome` or the agent/CLI/MCP envelope. Preferred: `MutationOutcome` gains `warnings?: string[]`; `mutateRemote` carries it to the success envelope. Reads have no warnings.

## CLI

- `add`: `--remind <value>`, `--remind-in <duration>`, `--timezone <IANA>`.
- `update`: the same plus `--no-remind`.
- Duration parser: `/^(\d+)(m|h|d)$/` → minutes/hours/days.
- Output includes `reminderAt` and `warnings` when present.

## MCP

- `todo_create_task`: `reminderAt` (string | number), `reminderInMinutes` (number), `timeZone` (string).
- `todo_update_task`: the same plus `clearReminder` (boolean).
- Return `warnings` in the success envelope.

## Tests

- `resolveReminder` unit tests:
  - ISO with offset, epoch, wall clock with `Asia/Shanghai`, wall clock without zone (error).
  - `America/New_York` around the spring-forward and fall-back boundaries.
  - relative durations and clearing.
  - past rejection; 19-minute warning; disabled warning.
- CLI tests: flags, JSON envelope, no PUT on invalid input.
- MCP tests: schema accepts the new fields, warnings propagate.
- Backend recurrence test: `buildNextTask` keeps the same reminder offset from the due date.

## Risks

- DST ambiguity/nonexistent times: `@date-fns/tz` resolves them deterministically; tests pin the expected behavior.
- Server clock skew: reject past reminders using the server clock; documented.
- Phone not syncing in time: warning only; the user is told.
