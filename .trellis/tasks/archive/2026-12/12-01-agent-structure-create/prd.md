# PRD: List and group creation with user confirmation

## Goal

Let an external agent create a new list (optionally inside a group) or a new group, but only after an explicit user confirmation.

## Requirements

### R1. Backend creation

- `createList(db, { name, groupId? }, agentId)` and `createGroup(db, { name }, agentId)`.
- Trim names; reject empty.
- Reject case-insensitive duplicates among active lists/groups with `INVALID_INPUT` and the existing id.
- `groupId` must reference an active group; otherwise `NOT_FOUND`.
- `order = max(active orders) + 1`; new ids via `uid("list")` / `uid("group")`.
- Set `createdAt`, `updatedAt`, `updatedBy = agentId`.
- No rename or delete in this scope.

### R2. Confirmation is mandatory

- **MCP**: before creating, call `elicitation/create` with a form asking the user to confirm. Proceed only when `action === "accept"` and `confirm === true`. Decline/cancel → `USER_DECLINED`; unsupported/error → `CONFIRMATION_UNSUPPORTED`; no mutation in either case.
- **CLI**: `list add` / `group add` require `--confirm`. Without it, exit 2 and explain that the agent must ask the user first. This is a policy gate; the CLI cannot prove a human approved.
- `--dry-run` shows the planned object and writes nothing.

### R3. Surfaces

- CLI: `todo list add <name> [--group <id>] --confirm`, `todo group add <name> --confirm`.
- MCP: `todo_create_list { name, groupId? }`, `todo_create_group { name }`.
- The MCP tools perform elicitation themselves; no separate `confirm` argument is needed.
- Success envelopes include the created object and `changes`.

### R4. Compatibility and tests

- No app or schema changes; reuse `doSyncWith`/`mergeDB`.
- Tests: creation, order, group validation, duplicate rejection, attribution, preservation, CLI guard, MCP accept/decline/cancel/unsupported, zero transport calls on decline.
- Update docs and skill.

## Acceptance criteria

- [ ] `todo list add "Work" --confirm` creates one list with the next order; remote JSON verified.
- [ ] Without `--confirm`, the command exits 2 and performs no PUT.
- [ ] `todo group add "Home" --confirm` creates one group.
- [ ] Creating a list inside a group sets `groupId`; an unknown group returns `NOT_FOUND`.
- [ ] Duplicate names (case-insensitive) are rejected with the existing id.
- [ ] MCP `todo_create_list`/`todo_create_group` ask for confirmation; accept creates, decline/cancel/unsupported creates nothing and performs zero transport calls.
- [ ] `settings`, `deviceId`, `lastSyncAt` unchanged.
- [ ] Typecheck, tests and build pass.

## Out of scope

- List/group rename or delete.
- Moving existing lists between groups.
- Attachments.

## Constraints

- Node 20+.
- MCP SDK elicitation is the only enforceable human confirmation path.
