# PRD: Todo MCP server for AI agents

## Goal

Expose the same todo operations as structured MCP tools so Claude Code (local) and MCP-capable cloud agents (Hermes/OpenClaw if supported) can maintain todos without shell quoting. Shares the backend with the CLI.

## Requirements

### R1. Tools

- `todo_list_lists`, `todo_list_groups`
- `todo_list_tasks` (filters: myDay, today, overdue, completed, listId, search)
- `todo_get_task`
- `todo_create_task` (title, listId, dueDate, dueTime, importance, myDay, notes, steps)
- `todo_update_task` (id, patch fields)
- `todo_complete_task` (id, completed)
- `todo_set_my_day` (id, date or null)
- `todo_add_step`, `todo_toggle_step`, `todo_delete_step`
- `todo_move_task` (id, listId)
- `todo_delete_task` (id, confirm: true) — the only destructive tool; `confirm` is required

### R2. Schemas and behavior

- Strict JSON schemas (`additionalProperties: false`, `required` fields).
- Tool results are JSON text with the same envelope as the CLI (`ok`, `data`/`error`).
- Failures set `isError: true` and include the backend error code.
- `todo_delete_task` without `confirm: true` returns an error, not a deletion.

### R3. Transports

- **stdio**: `todo-mcp`, for Claude Code and local clients.
- **HTTP**: `todo-mcp --http`, default bind `127.0.0.1:8787`, requires `TODO_MCP_TOKEN`; `Authorization: Bearer <token>` for every request.
- No TLS termination in the server; deploy behind a reverse proxy/VPN if remote.
- Configuration (WebDAV env) is shared with the CLI; the MCP server must not accept credentials in tool arguments.

### R4. Errors

- Missing WebDAV config → the server starts, and every tool returns an error result with `code: "CONFIG_MISSING"` and the explicit remediation message: "AI todo maintenance requires WebDAV sync. Enable WebDAV in the app's sync settings, then set TODO_WEBDAV_URL, TODO_WEBDAV_USER and TODO_WEBDAV_PASSWORD." Do not return a bare code and do not attempt any write.
- Auth/network/conflict errors map 1:1 from the backend taxonomy and keep their human-readable messages.

## Acceptance criteria

- [ ] Claude Code lists tasks and creates one via stdio MCP.
- [ ] With WebDAV env unset, every tool returns `isError: true` with `CONFIG_MISSING` and the remediation message; no network call is attempted.
- [ ] HTTP transport rejects missing/incorrect bearer tokens; accepts the correct one.
- [ ] Every tool has a strict schema and returns parseable JSON.
- [ ] `todo_delete_task` requires `confirm: true`.
- [ ] `todo_set_my_day` supports clearing (`date: null`).
- [ ] `typecheck` and `test` pass; a mock backend covers tool routing.

## Out of scope

- OAuth/ per-user auth; a single static bearer token is enough.
- Attachments and list/group mutations.
- Streaming tool output.

## Constraints

- Reuse `tools/todo-agent` backend; no sync logic in the MCP layer.
- Node 20+, `@modelcontextprotocol/sdk`.
