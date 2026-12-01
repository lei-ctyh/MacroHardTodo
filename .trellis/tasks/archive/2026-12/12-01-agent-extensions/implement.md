# Implement: Agent bridge extensions

## Ordered plan

### Step 1 — Reminders (child `12-01-agent-reminders`)

- [ ] Add `@date-fns/tz` (or an equivalent DST-safe helper) to `tools/todo-agent`.
- [ ] Add reminder parsing/normalization to the backend: ISO with offset, epoch, wall clock + timezone, relative durations.
- [ ] Extend `CreateTaskInput` with `reminderAt`; reuse the existing update patch.
- [ ] Return warnings for short lead time and disabled `reminderEnabled`.
- [ ] Add CLI flags `--remind`, `--remind-in`, `--no-remind`, `--timezone`.
- [ ] Add MCP inputs `reminderAt`, `reminderInMinutes`, `clearReminder`, `timeZone`.
- [ ] Tests: timezone/DST, relative, past rejection, warnings, clearing, recurrence.
- [ ] Update `docs/ai-agent-bridge.md` and the `todo-maintenance` skill.

Gate: reminder tests pass; a wall-clock without a timezone fails with a clear message.

### Step 2 — List/group creation (child `12-01-agent-structure-create`)

- [ ] Add `createList`/`createGroup` backend mutators with duplicate/group validation and order rules.
- [ ] Add `USER_DECLINED`/`CONFIRMATION_UNSUPPORTED` error codes.
- [ ] Wire MCP `requestConfirmation` to `server.server.elicitInput`.
- [ ] Add `todo_create_list`/`todo_create_group`.
- [ ] Add CLI `list add`/`group add` with `--confirm`.
- [ ] Tests: accept/decline/cancel/unsupported, no mutation on decline, duplicates, order, group validation.
- [ ] Update docs and skill.

Gate: decline/unsupported cases perform zero transport calls.

### Step 3 — Integration (parent)

- [x] Full test suite, typecheck, build (283 tests; both bundles built).
- [x] Local WebDAV smoke: reminders (relative/ISO/wall clock/clear), list/group creation with `--confirm`, duplicates, preservation (32 checks).
- [x] MCP confirmation: automated stdio unit tests plus a real stateful HTTP elicitation accept/decline end-to-end test.
- [x] Docs review against `--help` and tool schemas.
- [ ] Manual real-WebDAV + phone sync check (requires user credentials).

## Verification results (2026-12-01)

- `npx vitest run` — 22 files, 283 tests passed.
- `npm --prefix tools/todo-agent run typecheck` — passed.
- `npm --prefix tools/todo-agent run build` — `dist/cli.js` 247.4 KB, `dist/mcp.js` 1.1 MB.
- Local WebDAV smoke (`.test-artifacts/agent-extensions-smoke/run.mjs`, not committed): 32 checks passed — relative/ISO/wall-clock reminders, missing-timezone rejection with zero PUTs, clearing, short-lead warning, list/group creation with `--confirm`, duplicate rejection, group assignment, and settings/deviceId/lastSyncAt preservation.
- MCP HTTP elicitation: stateful sessions deliver the confirmation on the tool-call stream; accept creates exactly one object; decline/unsupported performs zero WebDAV calls.
- Remaining manual step: point `TODO_WEBDAV_*` at the real account, set a reminder and create a list/group, then sync desktop/mobile and confirm delivery.

## Validation commands

```bash
npm --prefix tools/todo-agent run typecheck
npm --prefix tools/todo-agent test
npm --prefix tools/todo-agent run build
npx vitest run
```

## Rollback

- Additive tool changes only; no app or schema changes.
- Revert the two feature commits; task creation/reminders remain valid data fields.

## Review gates

1. Reminder parsing/timezone contract review before MCP wiring.
2. Confirmation behavior review before docs.
3. Final integration review by the parent before archiving.
