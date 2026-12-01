# Implement: AI agent bridge for WebDAV todo maintenance

## Preconditions

- User has WebDAV sync configured in the app (URL, user, password).
- Remote document is plain JSON (E2E encryption is hidden/unsupported).
- No app code changes are planned.

## Ordered plan

### Step 1 — Backend contract (child `12-01-agent-webdav-backend`)

- [ ] Create `tools/todo-agent` package skeleton (package.json, tsconfig, vitest).
- [ ] Implement `config.ts` with env validation and the WebDAV-required error, including the explicit remediation message.
- [ ] Test: missing WebDAV env fails before any network call and the message names the app setting and the required variables.
- [ ] Implement `transport.ts` (`SyncTransport` subset: download/upload/MKCOL, ETag, auth errors).
- [ ] Implement `remote.ts` (download, JSON parse, encrypted detection, shape validation).
- [ ] Implement `mutations.ts` for the operation set in the PRD.
- [ ] Implement `agent.ts` (`readRemote`, `mutateRemote` using `doSyncWith`).
- [ ] Unit tests: mutations, settings/deviceId preservation, timestamp monotonicity, 412 retry, non-JSON body.
- [ ] Export a typed API for CLI/MCP.

Gate: review the mutation contract and the "no settings/deviceId/lastSyncAt change" test before starting CLI/MCP.

### Step 2 — CLI (child `12-01-agent-cli`, depends on Step 1)

- [ ] Implement argv parsing and the command set.
- [ ] Add `--json`, `--dry-run`, `--agent`.
- [ ] Add delete confirmation (`--yes`) and safe error envelopes.
- [ ] Add `--help` examples for agents.
- [ ] Manual smoke against a real WebDAV test document.

Gate: `todo tasks --json` and one write round-trip succeed against a test remote.

### Step 3 — MCP (child `12-01-agent-mcp`, depends on Step 1; parallel with Step 2)

- [ ] Add `@modelcontextprotocol/sdk` and tool schemas.
- [ ] Implement stdio transport.
- [ ] Implement HTTP transport with bearer auth and loopback default.
- [ ] Map backend errors to MCP error results.
- [ ] Add a Claude Code config example.

Gate: Claude Code can list tasks and create one via MCP stdio.

### Step 4 — Docs (child `12-01-agent-integration-docs`)

- [ ] Document WebDAV prerequisite and environment variables.
- [ ] Document CLI examples and MCP config for Claude Code.
- [ ] Document Hermes/OpenClaw shell usage.
- [ ] Write agent rules: read before write, never edit `data.json`, confirm deletes, avoid concurrent edits.
- [ ] Add troubleshooting and security notes (scoped app password, no encryption).

### Step 5 — Integration verification (parent)

- [ ] Configure a test WebDAV folder.
- [ ] CLI create/update/complete/myday/delete round-trip; verify remote JSON.
- [ ] MCP stdio round-trip.
- [ ] MCP HTTP round-trip with and without token.
- [ ] Sync desktop and mobile; confirm tasks appear with correct dates, reminders and My Day.
- [ ] Concurrent edit test: change a task from another client between download and upload; verify 412 retry.
- [ ] Verify `settings`, `deviceId`, `lastSyncAt` unchanged.

## Validation commands

```bash
# from the repo root
npm --prefix tools/todo-agent run typecheck
npm --prefix tools/todo-agent test
npm --prefix tools/todo-agent run build

# smoke (test credentials only)
TODO_WEBDAV_URL=... TODO_WEBDAV_USER=... TODO_WEBDAV_PASSWORD=... \
  node tools/todo-agent/dist/cli.js tasks --json
```

## Review gates

1. Planning review (this document set) before `task.py start`.
2. Backend contract review before CLI/MCP implementation.
3. CLI/MCP interface review before docs.
4. Final integration review owned by the parent task before archiving children.

## Rollback

- Standalone additive tool: no DB migration and no app changes.
- Rollback = remove `tools/todo-agent`, docs, and any agent configuration; the remote document stays valid.
- If a bad write occurs, restore from the desktop app's daily backups (`backups/todo-YYYY-MM-DD.json`) or the WebDAV version history.
