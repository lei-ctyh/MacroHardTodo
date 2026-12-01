<!-- TRELLIS:START -->
# Trellis Instructions

These instructions are for AI assistants working in this project.

This project is managed by Trellis. The working knowledge you need lives under `.trellis/`:

- `.trellis/workflow.md` — development phases, when to create tasks, skill routing
- `.trellis/spec/` — package- and layer-scoped coding guidelines (read before writing code in a given layer)
- `.trellis/workspace/` — per-developer journals and session traces
- `.trellis/tasks/` — active and archived tasks (PRDs, research, jsonl context)

If a Trellis command is available on your platform (e.g. `/trellis:finish-work`, `/trellis:continue`), prefer it over manual steps. Not every platform exposes every command.

If you're using Codex or another agent-capable tool, additional project-scoped helpers may live in:
- `.agents/skills/` — reusable Trellis skills
- `.codex/agents/` — optional custom subagents

Managed by Trellis. Edits outside this block are preserved; edits inside may be overwritten by a future `trellis update`.

<!-- TRELLIS:END -->

## AI todo maintenance

- 前置条件：先在 App 的 **设置 → WebDAV 多端同步** 启用 WebDAV。桥接只读写远端 `data.json`；未配置时返回 `CONFIG_MISSING` 并给出修复步骤。
- 先读后写：修改前用 `todo tasks --json` / `todo_list_tasks` 获取最新 id 与字段；禁止直接编辑远端 `data.json` 或本地 `todo-data.json`。
- 删除必须先向用户确认：CLI 加 `--yes`，MCP 传 `confirm: true`；不要修改 `settings`、`deviceId`、`lastSyncAt`。
- 创建列表/分组必须先向用户确认：MCP `todo_create_list`/`todo_create_group` 会用 elicitation 询问；CLI 需用户同意后加 `--confirm`。未确认返回 `USER_DECLINED`/`CONFIRMATION_UNSUPPORTED` 且不做任何写入。
- 合并是实体级 last-writer-wins：避免触碰用户正在编辑的任务，批量操作拆小提交。
- 完整配置、命令、MCP 与故障排查见 [docs/ai-agent-bridge.md](docs/ai-agent-bridge.md)。
