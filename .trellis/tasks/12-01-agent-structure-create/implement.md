# Implement: List and group creation with confirmation

## Checklist

- [ ] Add `createList`/`createGroup` to `src/mutations.ts` with name/duplicate/group/order rules.
- [ ] Add `USER_DECLINED` and `CONFIRMATION_UNSUPPORTED` to `src/errors.ts` and the exit-code map.
- [ ] Extend `McpDeps` with `requestConfirmation`; wire the default to `server.server.elicitInput` in `createTodoMcpServer`.
- [ ] Add `todo_create_list`, `todo_create_group` in `mcp-tools.ts`; call confirmation before `readRemote`.
- [ ] Add `list add`/`group add` to `cli.ts` with `--confirm`, `--group`, `--dry-run`; update help.
- [ ] Tests:
  - `mutations.test.ts`: create/duplicate/order/group/attribution/preservation.
  - CLI tests: confirm guard (zero PUT), accept (one create), dry-run, duplicate, unknown group.
  - MCP tests: accept/decline/cancel/unsupported; zero transport on decline.
- [ ] Update `docs/ai-agent-bridge.md` and `.claude/skills/todo-maintenance/SKILL.md` with the new commands/tools and the confirmation rule.

## Validation

```bash
npm --prefix tools/todo-agent run typecheck
npm --prefix tools/todo-agent test
npm --prefix tools/todo-agent run build
node tools/todo-agent/dist/cli.js --help
```

Manual checks:

- `todo list add "Work" --json` → exit 2, no PUT.
- `todo list add "Work" --confirm --json` → creates one list.
- `todo group add "Home" --confirm --json` → creates one group.
- Create a list inside a group and verify `groupId`.
- Duplicate name → `INVALID_INPUT` with the existing id.

## Gate

Confirmation decline/unsupported paths must be provably mutation-free before docs are updated.
