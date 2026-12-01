# PRD: AI agent bridge for WebDAV todo maintenance

## Goal

Let external AI agents (cloud Hermes/OpenClaw "龙虾", local Claude Code) maintain the user's todos through a headless bridge that speaks the existing WebDAV sync protocol. The bridge acts as an additional sync client so mobile and desktop keep their current behavior: they simply sync and see the agent's changes.

WebDAV sync is a hard prerequisite. No in-app AI UI, no local-file backend, no E2E-encrypted remotes in this scope.

## Users and scenarios

- A user chats with an agent on a cloud server from their phone or PC: "把今天逾期的任务整理到「我的一天」", "明天下午三点提醒我交周报", "把上周没做完的搬家任务拆成三步".
- The agent (Hermes/OpenClaw) runs on a cloud server and has no access to the user's PC.
- Claude Code runs on the local PC and uses the same bridge.
- The user may be on the phone app; changes made by the agent must reach the phone through normal sync.
- The user does not want the app to call an LLM directly.

## Requirements

### R1. WebDAV-only integration point

- The bridge reads and writes the same remote `data.json` used by desktop and mobile sync.
- If WebDAV is not configured, the bridge fails fast and **explicitly tells the user what to do**: "AI todo maintenance requires WebDAV sync. Enable WebDAV in the app's sync settings, then retry." Both the CLI and every MCP tool must surface this remediation message, not only an error code.
- It must not fall back to editing a local file.
- No schema change and no sync protocol change.

### R2. Shared todo operations

The bridge exposes one operation set used by both the CLI and MCP entry points:

- List lists, list groups, list tasks with filters (all / my day / today / overdue / completed / by list), get one task.
- Create a task (title, list, due date/time, importance, my day, notes, initial steps).
- Update a task (title, notes, due date/time, importance, my day).
- Complete / uncomplete a task.
- Delete a task as a tombstone (`deletedAt`), never a hard delete.
- Set or clear "My Day".
- Add, rename, toggle and delete steps.
- Move a task to another list.

List and group creation/rename are out of scope for the MVP; the agent can read them and must use an existing list.

### R3. Two entry points

- **CLI** for shell-capable agents: stable commands, `--json` output, `--dry-run`, explicit delete confirmation.
- **MCP server** for Claude Code and other MCP clients: structured tools, stdio transport, plus an authenticated HTTP transport for a cloud agent running on the same server as the bridge.

### R4. Attribution and merge semantics

- Every agent write sets `updatedBy = "agent:<name>"` and a monotonic `updatedAt` (`max(now, previous + 1)`).
- The bridge must not change `deviceId`, `settings`, or `lastSyncAt`.
- New entities use the existing id helpers (`uid("task")`, `uid("step")`).
- Deleting writes a tombstone so `mergeDB` semantics remain intact.

### R5. Safety

- Deleting a task requires an explicit confirmation flag/tool parameter.
- `--dry-run` returns the planned change without uploading.
- The agent must never edit `data.json` directly; CLI/MCP are the only supported paths.
- The bridge rejects encrypted WebDAV payloads with a clear message (E2E is hidden and out of scope).
- Credentials come from environment variables or a server-side secret store, never from committed files.

### R6. Observability

- Every operation returns a machine-readable summary: affected task ids, operation type, resulting sync status.
- Errors are classified: config missing, auth failed, remote invalid, encrypted remote, conflict, network error.

### R7. Cross-client consistency

- No changes to desktop or mobile apps.
- Agent changes become visible to both clients on their next sync.
- Documented latency expectations: mobile foreground > 60s, mobile background task ~15 min, desktop auto-sync ~5 min.

## Non-goals

- In-app AI assistant or chat UI.
- Local-file backend or desktop file watcher.
- End-to-end encrypted remotes (future).
- Field-level merge; existing entity-level last-writer-wins stays.
- Attachments, list/group creation, theme changes.
- Microsoft Graph as a transport (currently import-only).
- Immediate push delivery to the phone.

## Acceptance criteria

- [ ] With WebDAV unset, `todo tasks` and every MCP tool clearly state that WebDAV sync must be enabled (including what to configure), and no write is attempted.
- [ ] With WebDAV configured, `todo add "交周报" --due 2026-12-02 --myday` creates one task on the remote; both desktop and mobile receive it after a sync.
- [ ] `todo tasks --overdue --json` returns overdue tasks with stable ids and dates.
- [ ] `todo update <id> --due 2026-12-03`, `todo complete <id>`, `todo myday <id> --remove` each produce one upload and preserve unrelated fields.
- [ ] Completing a recurring task creates the next occurrence with the next due date, fresh steps and agent attribution; completing it again does not duplicate the occurrence.
- [ ] `todo delete <id>` without confirmation fails; with confirmation writes a tombstone that survives merge.
- [ ] MCP stdio tools list, create, update, complete and set My Day work from Claude Code.
- [ ] MCP HTTP tools work with a bearer token; requests without the token are rejected.
- [ ] A concurrent client edit between download and upload triggers the ETag retry path and does not lose the other side's change beyond documented LWW behavior.
- [ ] Remote `settings`, `deviceId`, `lastSyncAt` are byte-for-byte unchanged after an agent write.
- [ ] An encrypted/non-JSON remote produces a clear "encrypted remote not supported" error.
- [ ] Unit tests, typecheck and build pass; manual end-to-end verification is recorded in the task.

## Constraints

- No changes to `packages/core` schema or sync protocol; reuse `doSyncWith`, `mergeDB`, `normalizeDb`, `createTask`.
- New code lives in a standalone tool package; neither desktop nor mobile depends on it.
- Node 20+; plain JSON remote only.
- Task documents are in English; user-facing CLI/MCP messages may be English.

## Task map

| Child | Scope |
|---|---|
| `12-01-agent-webdav-backend` | Node storage backend: WebDAV transport, read/mutate/write, merge and retry, tests |
| `12-01-agent-cli` | `todo` CLI over the backend |
| `12-01-agent-mcp` | MCP server (stdio + HTTP) over the backend |
| `12-01-agent-integration-docs` | Setup, agent prompts, security notes, troubleshooting |

Ordering: backend first; CLI and MCP can proceed in parallel after the backend contract is stable; docs can start once command/tool names are fixed. Final integration review is owned by this parent task.
