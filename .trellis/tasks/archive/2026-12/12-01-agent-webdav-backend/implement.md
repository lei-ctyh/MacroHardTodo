# Implement: Headless WebDAV todo backend

## Checklist

### Package and tooling

- [ ] Create `tools/todo-agent/package.json` (private, type module, Node >=20), `tsconfig.json`, `vitest.config.ts`.
- [ ] Add scripts: `typecheck`, `test`, `build` (esbuild bundles for later CLI/MCP).
- [ ] Add `tools/*` to the root workspaces or document a separate install step.

### Config and errors

- [ ] `config.ts`: parse env, validate WebDAV fields, default `TODO_AGENT_ID=agent:unknown`.
- [ ] `errors.ts`: `BridgeError` with the code table from the design.

### Transport

- [ ] `transport.ts`: implement `webdavDownload`, `webdavUpload`, `webdavMkcol`, `webdavTest` with Basic auth and ETag.
- [ ] Map status codes to `BridgeError` codes.
- [ ] Inject `fetch` so tests can fake it.
- [ ] Make crypto methods throw `ENCRYPTED_REMOTE_UNSUPPORTED`.

### Remote

- [ ] `remote.ts`: GET → JSON parse → shape check → `normalizeDb`; non-JSON → `ENCRYPTED_OR_INVALID_REMOTE`.
- [ ] Return `{ db, etag }`.

### Mutations

- [ ] `touch()` helper with monotonic timestamps.
- [ ] Read helpers: lists, groups, tasks with filters, single task.
- [ ] `createTask` (order per `addTasksOnTop`, optional steps).
- [ ] `updateTask`, `completeTask`, `deleteTask` (tombstone), `setMyDay`, `moveTask`.
- [ ] Step add/update/toggle/delete touching the parent task.
- [ ] Every mutator returns `ChangeSummary`.

### Agent API

- [ ] `agent.ts`: `readRemote`, `mutateRemote` using core `doSyncWith`.
- [ ] Ensure settings/deviceId/lastSyncAt are never modified.
- [ ] Handle 412/conflict and surface `CONFLICT`.

### Tests

- [ ] `mutations.test.ts`: create/update/complete/delete/my-day/steps/move; order; tombstones.
- [ ] Preservation test for settings/deviceId/lastSyncAt.
- [ ] `transport.test.ts`: ETag, 412 retry, 401, non-JSON.
- [ ] `remote.test.ts`: missing doc, invalid shape, encrypted body.
- [ ] Run `npm --prefix tools/todo-agent test`.

## Validation

```bash
npm --prefix tools/todo-agent run typecheck
npm --prefix tools/todo-agent test
```

## Review gate

Before starting CLI/MCP: confirm the exported API and the preservation test pass. The parent task reviews this gate.
