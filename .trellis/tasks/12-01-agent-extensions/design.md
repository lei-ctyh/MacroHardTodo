# Design: Agent bridge extensions

## Context

- `Task.reminderAt` is an epoch millisecond value. The app schedules reminders locally after save/sync (`onDbSaved` → notification scheduler on mobile; a polling check on desktop).
- `reminderAt` is already accepted by the backend `TaskPatch`, but not by `CreateTaskInput`, the CLI or MCP.
- The CLI/MCP timezone is the cloud server's, which may differ from the user's device.
- List/group creation already exists in the app store: `addList` uses `max(active orders) + 1`; `addGroup` does the same; both use `uid("list")`/`uid("group")` and `touch`.
- MCP SDK 1.32.2 supports `elicitation/create`; `McpServer` exposes `server.server.elicitInput`.

## Decisions

### R1. Reminder input model

Accept three forms, normalize to an epoch:

| Input | Example | Timezone needed |
|---|---|---|
| ISO 8601 with offset/Z | `2026-12-02T09:00:00+08:00` | No |
| Epoch milliseconds | `1796115600000` | No |
| Wall clock | `2026-12-02 09:00` | Yes (`TODO_TIMEZONE` or `--timezone`) |
| Relative | `--remind-in 30m` / `reminderInMinutes` | No |

- Wall-clock conversion uses `@date-fns/tz` (`TZDate`) to handle DST correctly.
- Timezone resolution: CLI `--timezone` > `TODO_TIMEZONE`; MCP per-call `timeZone` > `TODO_TIMEZONE`.
- Validation: `reminderAt > now`; otherwise `INVALID_INPUT`.
- Warnings (successful write, `warnings: string[]` in the envelope):
  - `reminderAt - now < 20 minutes` → "The phone may not sync before this reminder fires."
  - `settings.reminderEnabled === false` → "Reminders are disabled in the app; this reminder will not be scheduled."
- Clearing: `--no-remind` / `clearReminder: true` sets `reminderAt = undefined` (null in the patch).
- `CreateTaskInput` gains `reminderAt?: number`; `updateTask` already supports it.
- Recurrence: no change; `buildNextTask` shifts the reminder based on the due-date offset.

### R2. Structural creation and confirmation

Backend mutators:

```ts
createList(db, { name: string; groupId?: string }, agentId): MutationOutcome<TaskList>
createGroup(db, { name: string }, agentId): MutationOutcome<TaskGroup>
```

- Trim; reject empty; reject case-insensitive duplicates among active entities with `INVALID_INPUT` and the existing id.
- Validate `groupId` with `activeGroups`; `NOT_FOUND` if missing.
- `order = max(active orders) + 1`; `id = uid("list"|"group")`; `createdAt/updatedAt/updatedBy`.
- No rename/delete.

MCP confirmation:

- Add `requestConfirmation?: (message: string) => Promise<boolean>` to `McpDeps`.
- `createTodoMcpServer` wires the default to:
  ```ts
  const result = await server.server.elicitInput({
    mode: "form",
    message: `Create ${kind} "${name}"?`,
    requestedSchema: {
      type: "object",
      properties: { confirm: { type: "boolean", title: "Create" } },
      required: ["confirm"],
    },
  });
  return result.action === "accept" && result.content?.confirm === true;
  ```
- Decline/cancel → `USER_DECLINED`; elicitation unsupported/throws → `CONFIRMATION_UNSUPPORTED`. No mutation in either case.
- Tests inject a fake `requestConfirmation`.

CLI confirmation:

- `todo list add <name> [--group <id>] --confirm`
- `todo group add <name> --confirm`
- Without `--confirm`: exit 2 with a message naming the object and telling the agent to ask the user first. This is policy, not cryptographic proof; document it.
- `--dry-run` shows the planned creation without a PUT.

New error codes: `USER_DECLINED` (exit 2), `CONFIRMATION_UNSUPPORTED` (exit 2).

### Tool/command surface

- CLI: `--remind <value>`, `--remind-in <duration>`, `--no-remind`, `--timezone <IANA>` on `add`/`update`; `list add`, `group add`.
- MCP: `todo_create_task`/`todo_update_task` gain `reminderAt`, `reminderInMinutes`, `clearReminder`, `timeZone`; new `todo_create_list` and `todo_create_group`.
- Envelopes gain an optional `warnings: string[]` (success only).

## Risks and mitigations

- **Stale reminders:** a cloud-set reminder may not reach the phone before it fires. Warnings + docs + a future in-app approval/push mechanism. Do not silently drop.
- **Confirmation bypass in CLI:** `--confirm` can be passed by an agent. Document that the CLI is policy-enforced; MCP elicitation is the enforceable path.
- **Timezone mistakes:** require an explicit zone for wall-clock input; never assume the server's zone.
- **Duplicate lists:** reject case-insensitive duplicates and return the existing id.

## Testing

- Timezone: UTC, `Asia/Shanghai`, `America/New_York` DST boundary; wall clock vs ISO.
- Relative reminders and clearing.
- Past reminder rejection, lead-time warning, disabled-notification warning.
- Recurrence next task reminder shift.
- List/group creation: order, group validation, duplicate rejection, attribution, settings preservation.
- MCP confirmation: accept, decline, cancel, unsupported; assert zero transport calls on decline.
- CLI `--confirm` guard and dry-run.
- Docs examples against real help output.
