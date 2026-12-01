# PRD: Agent integration docs and prompts

## Goal

Make it possible for a user to configure and use the AI agent bridge in under 10 minutes, with clear rules that prevent data loss. Cover cloud Hermes/OpenClaw, local Claude Code, and the mobile/PC sync expectations.

## Deliverables

### R1. Setup guide

- WebDAV prerequisite: where to configure it in the app, and a note that the AI bridge does not work without it.
- Required environment variables and an example command.
- Data path note: the bridge uses the remote `data.json`, not the local app file.
- Security: use a scoped WebDAV app password; no E2E encryption support; keep credentials in the server secret store.

### R2. CLI guide

- Install/build instructions (bundle output, Node requirement).
- Copy-paste examples for: list tasks, create with due date, complete, set My Day, add a step, delete with confirmation.
- `--json`/`--dry-run` and exit-code table.

### R3. MCP guide

- Claude Code configuration (`.mcp.json` / `claude mcp add`).
- HTTP transport setup for a cloud agent: bind loopback, bearer token, reverse proxy note.
- Example prompts: "整理今天逾期任务", "为搬家任务拆步骤".

### R4. Agent rules

- Read before write: always list the current tasks first.
- Never edit `data.json` directly; use CLI/MCP only.
- Confirm destructive operations with the user before calling delete.
- Avoid touching tasks the user is actively editing.
- Report a summary of changes.
- Create reminders with at least a 20–30 minute buffer because of sync latency.

### R5. Troubleshooting

- Missing WebDAV config: show the exact remediation message ("AI todo maintenance requires WebDAV sync. Enable WebDAV in the app's sync settings, then set TODO_WEBDAV_URL, TODO_WEBDAV_USER and TODO_WEBDAV_PASSWORD.") and where to enable it.
- 401/403, non-JSON remote, 412 conflict, mobile not seeing changes yet.
- Sync latency expectations: mobile foreground >60s, background ~15min; desktop ~5min.
- How to verify with `todo tasks --json`.

## Acceptance criteria

- [ ] A new user can follow the guide from zero to a successful `todo tasks --json`.
- [ ] Claude Code MCP setup is copy-paste correct.
- [ ] Cloud Hermes/OpenClaw shell setup is copy-paste correct, including a scoped credential warning.
- [ ] Agent rules are explicit and included in the shared AGENTS/CLAUDE instructions or a referenced skill.
- [ ] Troubleshooting covers all backend error codes.

## Out of scope

- Per-agent bespoke UI.
- Translation of the whole guide beyond what the repo normally ships.
