# Design: List and group creation with confirmation

## Backend

Add to `tools/todo-agent/src/mutations.ts`:

```ts
export interface CreateListInput {
  name: string;
  groupId?: string;
}

export function createList(db: DB, input: CreateListInput, agentId: string): MutationOutcome<TaskList>;
export function createGroup(db: DB, input: { name: string }, agentId: string): MutationOutcome<TaskGroup>;
```

Rules:

- `name = input.name.trim()`; empty or length > 100 → `INVALID_INPUT`.
- Duplicate check against `activeLists(db)` / `activeGroups(db)` with `localeCompare(..., undefined, { sensitivity: "accent" })` or `toLocaleLowerCase()`; return `INVALID_INPUT` with `details.existingId`.
- `groupId` validated with `activeGroups`; missing → `NOT_FOUND`.
- `order = Math.max(-1, ...active.map((x) => x.order)) + 1`.
- New entity:
  ```ts
  { id: uid("list" | "group"), name, order, groupId?, createdAt: now, updatedAt: now, updatedBy: agentId }
  ```
- Summary actions: `list.create`, `group.create`.
- No app/core changes.

## Error taxonomy

Add:

- `USER_DECLINED` — exit 2; the user declined the confirmation.
- `CONFIRMATION_UNSUPPORTED` — exit 2; the client cannot ask the user.

Update `errors.ts`, the exit-code map, CLI/MCP error envelopes, docs and tests.

## MCP confirmation

`McpDeps` gains:

```ts
requestConfirmation?: (message: string) => Promise<boolean>;
```

`createTodoMcpServer` wires the default after constructing `server`:

```ts
const effectiveDeps: McpDeps = {
  ...deps,
  requestConfirmation:
    deps.requestConfirmation ??
    (async (message) => {
      const result = await server.server.elicitInput({
        mode: "form",
        message,
        requestedSchema: {
          type: "object",
          properties: { confirm: { type: "boolean", title: "Create" } },
          required: ["confirm"],
        },
      });
      return result.action === "accept" && result.content?.confirm === true;
    }),
};
```

Behavior in `todo_create_list` / `todo_create_group`:

1. Validate args and configuration first.
2. Build a message naming the object and target group (if any).
3. `requestConfirmation`:
   - true → run `mutateRemote`.
   - false → `USER_DECLINED`, no transport call.
   - throws → `CONFIRMATION_UNSUPPORTED` (include the client limitation).
4. Return the standard success envelope.

The elicitation happens before `readRemote`, so a decline performs zero WebDAV calls. Tests inject a fake `requestConfirmation`.

## CLI

- `todo list add <name> [--group <id>] --confirm`
- `todo group add <name> --confirm`
- Without `--confirm`: throw `USER_DECLINED`-style error (exit 2) with a message telling the agent to ask the user and re-run with `--confirm`.
- `--dry-run`: run the pure mutator against the remote in dry-run mode and return the planned object without a PUT. Confirmation is still required.
- Help includes examples and the "ask the user first" rule.

## Surfaces

- MCP tools: `todo_create_list`, `todo_create_group`.
- CLI commands: `list add`, `group add`.
- No `todo_delete_list`/`todo_delete_group` or rename tools.

## Tests

- Backend: create list/group; order; groupId; duplicate (same case, different case); empty/too-long names; attribution; preservation.
- CLI: `--confirm` required; dry-run; unknown group; duplicate; JSON envelope.
- MCP: accept creates; decline/cancel/unsupported returns the right code and zero transport calls; fake confirmation receives the expected message.
- Docs: exact command/tool names and the confirmation limitation.
