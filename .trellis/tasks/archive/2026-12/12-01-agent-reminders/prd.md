# PRD: Reminder support for the agent bridge

## Goal

Let external agents set, change and clear task reminders through the CLI and MCP, with correct timezone handling and honest warnings about sync latency.

## Requirements

### R1. Accepted inputs

- ISO 8601 with offset or `Z`: `2026-12-02T09:00:00+08:00`.
- Epoch milliseconds: `1796115600000`.
- Wall clock: `2026-12-02 09:00` — requires a timezone.
- Relative: `--remind-in 30m`, `2h`, `1d`; MCP `reminderInMinutes`.
- Clear: `--no-remind`; MCP `clearReminder: true`.

### R2. Timezone

- CLI: `--timezone <IANA>` overrides `TODO_TIMEZONE`.
- MCP: per-call `timeZone` overrides `TODO_TIMEZONE`.
- A wall-clock input without an explicit timezone fails with `INVALID_INPUT` and tells the user to set `TODO_TIMEZONE` or pass an offset.
- Conversion must be DST-correct; do not assume the server's local timezone.

### R3. Validation and warnings

- `reminderAt` must be in the future; otherwise `INVALID_INPUT`.
- Successful writes may include `warnings: string[]`:
  - lead time under 20 minutes: the phone may not sync in time;
  - `settings.reminderEnabled === false`: the app will not schedule it.
- Warnings never block the write.

### R4. Integration

- `CreateTaskInput` gains `reminderAt`; `updateTask` already supports it.
- CLI: `add` and `update` accept `--remind`, `--remind-in`, `--no-remind`, `--timezone`.
- MCP: `todo_create_task` and `todo_update_task` accept `reminderAt`, `reminderInMinutes`, `clearReminder`, `timeZone`.
- Recurring task completion keeps the existing `buildNextTask` reminder shift.

### R5. Tests and docs

- Tests for UTC, `Asia/Shanghai`, a DST-boundary zone, relative durations, past rejection, warnings, clearing and recurrence.
- Update `docs/ai-agent-bridge.md` and `.claude/skills/todo-maintenance/SKILL.md`.

## Acceptance criteria

- [ ] `todo add "x" --remind-in 15m --json` sets `reminderAt` to `now + 15m` and includes a warning.
- [ ] `--remind "2026-12-02 09:00"` without a timezone fails with a clear `INVALID_INPUT`; no PUT.
- [ ] The same input with `--timezone Asia/Shanghai` produces the correct epoch.
- [ ] ISO with offset works without any timezone configuration.
- [ ] Past reminders are rejected; `--no-remind` clears.
- [ ] Disabled reminders produce a warning but still save.
- [ ] Completing a recurring task with a reminder shifts the next instance's reminder.
- [ ] MCP exposes the same behavior and warnings.
- [ ] Typecheck, tests and build pass.

## Out of scope

- Natural-language parsing ("tomorrow morning").
- Changing the app's notification scheduler.
- Push delivery.
- Attachments.

## Constraints

- Node 20+.
- Reuse the existing `reminderAt` field and scheduler; no schema change.
