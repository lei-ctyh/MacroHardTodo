# PRD: todo CLI for AI agents

## Goal

Give shell-capable AI agents (Hermes, OpenClaw/Lobster, Claude Code) a stable command-line interface to the WebDAV todo backend. The CLI is the universal entry point when an MCP client is unavailable.

## Requirements

### R1. Global behavior

- Bin name: `todo`.
- Global flags: `--json`, `--dry-run`, `--agent <name>`, `--help`.
- Configuration from environment variables (see the parent design); never accept the password as a command-line flag.
- If WebDAV configuration is missing, every command prints the remediation message to stderr ("AI todo maintenance requires WebDAV sync. Enable WebDAV in the app's sync settings, then set TODO_WEBDAV_URL, TODO_WEBDAV_USER and TODO_WEBDAV_PASSWORD.") and exits 2. With `--json`, return `{ ok: false, error: { code: "CONFIG_MISSING", message: "<same text>" } }`.
- Human-mode errors are printed to stderr; in `--json` mode the error envelope is printed to stdout so the stream stays machine-parseable, and the exit code still signals failure.
- Exit codes follow the backend error taxonomy.
- `--json` output is machine-readable and stable; human output is allowed only without `--json`.

### R2. Commands

Reads:

- `todo lists [--json]`
- `todo groups [--json]`
- `todo tasks [--myday] [--today] [--overdue] [--completed] [--list <id>] [--search <text>] [--json]`
- `todo task <id> [--json]`

Writes:

- `todo add <title> [--list <id>] [--due YYYY-MM-DD] [--time HH:mm] [--importance high|normal] [--myday] [--notes <text>] [--step <title>]...`
  - When `--list` is omitted, use the fixed default list (`DEFAULT_LIST_ID`); fall back to the first active list only if the default list is missing.
- `todo update <id> [--title ...] [--due ...] [--time ...] [--importance ...] [--notes ...]`
- `todo complete <id>`, `todo uncomplete <id>`
- `todo myday <id> [--date today|YYYY-MM-DD|--remove]`
- `todo step add <taskId> <title>`, `todo step toggle <taskId> <stepId>`, `todo step delete <taskId> <stepId>`
- `todo move <id> --list <id>`
- `todo delete <id> --yes`

### R3. Safety and output

- `delete` without `--yes` exits 2 and prints the task title for confirmation.
- `--dry-run` performs the read and mutation preview but does not upload.
- Delete writes a tombstone (backend behavior).
- Success JSON: `{ ok: true, data, changes, uploaded, message }`.
- Error JSON: `{ ok: false, error: { code, message } }`.

### R4. Agent ergonomics

- `--help` includes copy-paste examples.
- Read commands never require a write; agents can inspect before acting.
- Dates accept `today`, `tomorrow`, `YYYY-MM-DD`; times accept `HH:mm`.
- Unknown ids produce `NOT_FOUND` with a hint to run `todo tasks --json`.

## Acceptance criteria

- [ ] `todo tasks --overdue --json` returns a stable array with ids, titles, due dates and list ids.
- [ ] With WebDAV env unset, every command prints the remediation message and exits 2; no network call is attempted.
- [ ] `todo add` creates exactly one task; `--dry-run` uploads nothing.
- [ ] `todo update`, `complete`, `myday`, `step add/toggle`, `move` each change only the target entity.
- [ ] `todo delete` requires `--yes`; with it, the task is tombstoned and disappears from active queries.
- [ ] Exit codes match the taxonomy; errors are stderr.
- [ ] Human output is readable; `--json` output parses with `JSON.parse`.

## Out of scope

- List/group creation.
- Attachments.
- Offline queueing.

## Constraints

- Implemented on top of `tools/todo-agent`; no duplicated sync logic.
- No interactive prompts; agents cannot answer them.
