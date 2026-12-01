# PRD: Agent bridge extensions — reminders and list/group creation

## Goal

Extend the external AI agent bridge (`tools/todo-agent`) with two capabilities the user requested:

1. **Reminder scheduling** that is timezone-safe and honest about sync latency.
2. **List and group creation** that requires explicit user confirmation.

Attachments remain out of scope.

## Requirements

### R1. Reminders

- CLI and MCP can set, change and clear a task's `reminderAt`.
- Absolute reminders accept an ISO 8601 timestamp with offset, an epoch millisecond value, or a wall-clock `YYYY-MM-DD HH:mm` interpreted in `TODO_TIMEZONE` (or a per-call time zone).
- Relative reminders (`--remind-in 30m`, MCP `reminderInMinutes`) need no timezone.
- A wall-clock input without a timezone must fail with a clear `INVALID_INPUT` message.
- Past reminders are rejected.
- Warnings (not errors) are returned when:
  - the reminder is within 20 minutes (device sync may miss it);
  - `settings.reminderEnabled` is false (the app will not schedule it).
- Clearing uses `--no-remind` / MCP `clearReminder: true`.
- Recurring tasks keep the existing `buildNextTask` reminder shift.

### R2. List and group creation

- New backend mutators create a list (optionally inside a group) and a group.
- Names are trimmed, non-empty and unique (case-insensitive) among active lists/groups; duplicates return `INVALID_INPUT` with the existing id.
- `groupId` must reference an active group.
- Order is `max(active orders) + 1`; timestamps and `updatedBy` follow the agent contract.
- **User confirmation is mandatory**:
  - MCP uses `elicitation/create`; the operation runs only when the user accepts and confirms. Clients without elicitation support get a clear error instead of a silent creation.
  - CLI requires `--confirm`; without it the command fails with guidance. The CLI cannot prove a human approved, so the docs require the agent to ask first.
- No list/group deletion or rename in this scope.

### R3. Compatibility

- No changes to desktop or mobile apps.
- Existing CLI/MCP commands and tool names remain stable.
- No DB schema change; reuse `doSyncWith` / `mergeDB`.
- No attachments, no E2E encryption support.

### R4. Documentation and tests

- Update `docs/ai-agent-bridge.md` and the `todo-maintenance` skill.
- Unit tests for timezone conversion, warnings, duplicate names, order, confirmation accept/decline/unsupported, and no-mutation-on-decline.
- Full suite and build pass.

## Acceptance criteria

- [ ] `todo add "..." --remind-in 15m` sets `reminderAt`; the JSON output includes the epoch and the short-lead warning.
- [ ] `--remind "2026-12-02 09:00"` without a timezone fails with `INVALID_INPUT`; with `TODO_TIMEZONE=Asia/Shanghai` it sets the correct epoch.
- [ ] `--remind "2026-12-02T09:00:00+08:00"` works without a timezone setting.
- [ ] Past reminders are rejected; `--no-remind` clears.
- [ ] A reminder inside 20 minutes and a disabled `reminderEnabled` produce warnings.
- [ ] MCP exposes the same reminder inputs and warnings.
- [ ] `todo list add "Work" --confirm` creates one list; without `--confirm` it fails with no mutation.
- [ ] MCP `todo_create_list`/`todo_create_group` ask for confirmation via elicitation; decline/cancel/unsupported creates nothing.
- [ ] Duplicate names and unknown groups return `INVALID_INPUT`/`NOT_FOUND` with the existing id where applicable.
- [ ] `settings`, `deviceId`, `lastSyncAt` remain unchanged.
- [ ] Docs and skill updated; typecheck, tests and build pass.

## Non-goals

- Attachments.
- List/group rename or delete.
- Natural-language date parsing.
- Changing the app's reminder scheduler.
- Field-level merge.

## Constraints

- Node 20+, plain JSON WebDAV remote.
- Reuse core model/merge/sync helpers.
- Confirmation is enforced only where the client supports elicitation; the CLI limitation must be documented honestly.

## Task map

| Child | Scope |
|---|---|
| `12-01-agent-reminders` | Backend/CLI/MCP reminder inputs, timezone conversion, warnings, tests, docs |
| `12-01-agent-structure-create` | Backend/CLI/MCP list and group creation, confirmation, tests, docs |

Ordering: reminders first (smaller, no new confirmation machinery), then structural creation. The parent owns final integration and docs review.
