# Design: Headless WebDAV todo backend

## Module layout

```
tools/todo-agent/src/
  config.ts      loadConfig(env): BridgeConfig
  errors.ts      BridgeError { code, message, cause? }
  transport.ts   Node WebDAV SyncTransport
  remote.ts      fetchRemote(cfg, transport): { db, etag }
  mutations.ts   pure DB mutators + ChangeSummary
  agent.ts       readRemote, mutateRemote
  index.ts       public exports
```

## Types

```ts
interface BridgeConfig {
  webdavUrl: string;
  webdavUser: string;
  webdavPassword: string;
  agentId: string;        // default "agent:unknown"
  encrypt: false;         // fixed for this scope
}

interface ChangeSummary {
  action: string;
  taskIds: string[];
  details?: Record<string, unknown>;
}

interface MutateResult<T> {
  result: T;
  summary: ChangeSummary;
  uploaded: boolean;
  syncMessage: string;
}
```

## WebDAV transport

Implement the `SyncTransport` methods used by `doSyncWith`:

- `webdavDownload(url, user, password)`: GET with Basic auth; return `{ body, etag }`; 404 → `null`; 401/403 → `AUTH_FAILED`; other non-2xx → `NETWORK_ERROR`.
- `webdavUpload(url, user, password, body, ifMatch)`: PUT with Basic auth, `Content-Type: application/json`, `If-Match` when provided; 412 → `{ status, precondition: true }`; 401/403 → `AUTH_FAILED`.
- `webdavMkcol`: MKCOL; ignore 405/409 (already exists); log others.
- `cryptoEncrypt` / `cryptoDecrypt`: throw `ENCRYPTED_REMOTE_UNSUPPORTED`.
- `webdavUploadBinary` / `webdavDownloadBinary`: unused; throw `UNSUPPORTED`.
- `webdavTest`: GET the folder/file and map status.

Use Node's global `fetch` (undici). MKCOL is a custom method; if the runtime rejects it, fall back to `node:http`/`node:https`. Keep the transport single-purpose and testable with an injected `fetch` implementation.

## Remote read

```ts
async function fetchRemote(cfg, transport) {
  const url = resolveDataUrl(cfg.webdavUrl);
  const res = await transport.webdavDownload(url, cfg.webdavUser, cfg.webdavPassword);
  if (!res) throw new BridgeError("REMOTE_NOT_FOUND", ...);
  let parsed;
  try { parsed = JSON.parse(res.body); }
  catch { throw new BridgeError("ENCRYPTED_OR_INVALID_REMOTE", ...); }
  if (!Array.isArray(parsed?.lists) || !Array.isArray(parsed?.tasks)) {
    throw new BridgeError("REMOTE_INVALID", ...);
  }
  return { db: normalizeDb(parsed), etag: res.etag };
}
```

Note: `normalizeDb` fills defaults; the write path passes `db` into `doSyncWith`, which re-downloads. The agent's `db` must keep the downloaded `settings` object (do not reset it).

## Write path

```ts
async function mutateRemote(cfg, mutator) {
  const { db } = await fetchRemote(cfg, transport);
  const { result, summary } = mutator(db);
  const outcome = await doSyncWith(db, cfg, transport);
  return { result, summary, uploaded: outcome.uploaded, syncMessage: outcome.message };
}
```

`doSyncWith` downloads again, merges `mergeDB(local, remote)`, uploads with ETag, retries once on 412. This double GET is intentional: the second GET is the authoritative base for merging.

Dry-run: run `fetchRemote` + mutator, return the summary without `doSyncWith`.

## Mutation helpers

- A shared `touch(entity, agentId)` sets `updatedAt = Math.max(Date.now(), entity.updatedAt + 1)` and `updatedBy`.
- `createTask` uses core `createTask(db.deviceId, input)`, then assigns `order` per `settings.addTasksOnTop`.
- `completeTask` mirrors the app's `toggleComplete` for recurrence: on the incomplete → completed transition, `nextDateForTask` + `buildNextTask` append the next occurrence unless an active task with the same `occurrenceKey` exists; the new task is touched with the agent identity. Uncomplete does not remove it.
- Steps live inside the task; mutating a step also touches the parent task.
- `deleteTask` sets `deletedAt` and touches; `restore` is out of scope.
- `moveTask` updates `listId` and order; validates the target list with `activeLists`.
- Filters use core `activeTasks`, `todayISO`, `isOverdue`-equivalent logic from the app. Implement small pure helpers to avoid depending on UI code.

## Error taxonomy

| Code | Exit (CLI) | When |
|---|---|---|
| `CONFIG_MISSING` | 2 | Any required env missing; message must say: "AI todo maintenance requires WebDAV sync. Enable WebDAV in the app's sync settings, then set TODO_WEBDAV_URL, TODO_WEBDAV_USER and TODO_WEBDAV_PASSWORD." |
| `INVALID_INPUT` | 2 | Bad id/date/field |
| `NOT_FOUND` | 2 | Task/list id missing |
| `CONFLICT` | 3 | Second 412 |
| `REMOTE_INVALID` | 4 | Shape validation failed |
| `ENCRYPTED_OR_INVALID_REMOTE` | 4 | Non-JSON body; message must explain that E2E-encrypted sync is not supported and to disable encryption |
| `AUTH_FAILED` | 5 | 401/403 |
| `NETWORK_ERROR` | 5 | Timeout/5xx |
| `INTERNAL` | 1 | Unexpected |

The `CONFIG_MISSING` and `ENCRYPTED_OR_INVALID_REMOTE` messages are shown directly to the user by the CLI and MCP; they must be actionable, not just codes.

## Testing

- `mutations.test.ts`: seed a fixture DB; assert each mutation, timestamp monotonicity, tombstones, settings preservation.
- `transport.test.ts`: fake fetch returning ETag, then 412 once, then 200; assert one retry and merged upload.
- `remote.test.ts`: non-JSON body, missing document, shape errors.
- Fixtures in `test/fixtures/`, generated DBs; no real credentials.
