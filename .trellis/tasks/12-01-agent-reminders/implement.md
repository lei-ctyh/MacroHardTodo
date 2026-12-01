# Implement: Reminder support

## Checklist

- [ ] Add `@date-fns/tz` to `tools/todo-agent/package.json`; run `npm install`.
- [ ] Extend `BridgeConfig`/`loadConfig` with optional `timeZone` (`TODO_TIMEZONE`), validating IANA names.
- [ ] Add `src/reminder.ts` with `resolveReminder` and the duration parser.
- [ ] Extend `CreateTaskInput` with `reminderAt`; ensure `createTask` passes it through.
- [ ] Add `warnings?: string[]` to `MutationOutcome`; carry it through `mutateRemote` and the CLI/MCP envelopes.
- [ ] CLI: add `--remind`, `--remind-in`, `--no-remind`, `--timezone` to `add`/`update`; update help and validation.
- [ ] MCP: add `reminderAt`, `reminderInMinutes`, `clearReminder`, `timeZone` to `todo_create_task`/`todo_update_task`.
- [ ] Tests:
  - `test/reminder.test.ts`: ISO+offset, epoch, wall clock with/without zone, DST zones, relative, clear, past rejection, warnings.
  - CLI: flags, invalid input -> exit 2 and zero PUTs, warnings in JSON.
  - MCP: schema and warnings.
  - Backend recurrence: next instance reminder offset.
- [ ] Update `docs/ai-agent-bridge.md` and `.claude/skills/todo-maintenance/SKILL.md`.

## Validation

```bash
npm --prefix tools/todo-agent run typecheck
npm --prefix tools/todo-agent test
npm --prefix tools/todo-agent run build
node tools/todo-agent/dist/cli.js --help
```

Manual checks:

- `todo add "x" --remind-in 30m --json` → epoch + warning.
- `todo add "x" --remind "2026-12-02 09:00" --json` without a zone → exit 2, no PUT.
- Same with `--timezone Asia/Shanghai` → correct epoch.
- `todo update <id> --no-remind --json` → `reminderAt` cleared.

## Gate

Timezone contract and warning semantics reviewed before starting list/group creation.
