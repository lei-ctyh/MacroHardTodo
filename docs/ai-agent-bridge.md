# AI Agent 桥接指南

让云端 Hermes/OpenClaw 或本地 Claude Code 通过 WebDAV 维护你的 MacroHard Todo 任务。

桥接是一个**独立的第三方同步客户端**：它读写远端 `data.json`，手机和桌面端不需要任何改动，按原有节奏同步后即可看到 Agent 的修改。

- 工具目录：[apps/agent-bridge](../apps/agent-bridge)
- Agent 规则（仓库级）：[AGENTS.md](../AGENTS.md#ai-todo-maintenance)
- Claude Code 技能：[.claude/skills/todo-maintenance/SKILL.md](../.claude/skills/todo-maintenance/SKILL.md)

---

## 1. 前置条件：必须先启用 WebDAV

App 本身不依赖 WebDAV，但没有 WebDAV 时桥接无法工作。

1. 打开 App：**设置 → WebDAV 多端同步**（`settings.webdavSync`）。
2. 填写 WebDAV 地址、用户名、密码（坚果云请使用**应用密码**）。
3. 点击同步一次，让远端生成 `MacroHardTodo/data.json`。
4. 把同一组地址与凭据填到 Agent 的环境变量中。

如果未配置，CLI 和每个 MCP 工具都会返回 `CONFIG_MISSING`，并原样给出修复提示：

> AI todo maintenance requires WebDAV sync. Enable WebDAV in the app's sync settings, then set TODO_WEBDAV_URL, TODO_WEBDAV_USER and TODO_WEBDAV_PASSWORD.

桥接不会退回到编辑本地文件，也不会创建带默认设置的新文档。

---

## 2. 架构

```
Hermes / OpenClaw（云端）        Claude Code（本地）
          │  shell 或 MCP              │  MCP (stdio / http)
          ▼                            ▼
                 apps/agent-bridge
        ┌────────────────────────────────┐
        │ CLI (`todo`)    MCP (`todo-mcp`)│
        │       共享的纯 DB 变更逻辑       │
        │  WebDAV 传输 + ETag/If-Match    │
        └────────────────────────────────┘
                       │ GET / PUT / MKCOL
                       ▼
              远端 data.json
                       ▲
          ┌────────────┴────────────┐
     桌面端（约 5 分钟）        手机端（前台 >60s / 后台约 15 分钟）
```

桥接复用核心的 `doSyncWith` / `mergeDB` / `normalizeDb`，因此 ETag 冲突重试、软删除墓碑和 LWW 合并行为与 App 完全一致。

**数据路径**：桥接操作的是远端 `MacroHardTodo/data.json`（或你传入的完整 `data.json` URL），不是电脑上的本地 `todo-data.json`。

---

## 3. 安装与构建

要求 Node.js 20 或更高版本。

### 方式 A：通过 npm / npx 直接使用（推荐，无需拉取源码）

- **MCP 服务器（免安装，一行启动）**：

```bash
npx -y macrohard-todo-mcp --help
```

- **全局安装 CLI 与 MCP（同时注册 `todo`、`todo-mcp`、`macrohard-todo-mcp`）**：

```bash
npm install -g macrohard-todo-mcp
todo --help
```

### 方式 B：从源码本地构建（开发调试）

```bash
# 仓库根目录安装 workspace 依赖
npm install

# 构建桥接（输出 dist/cli.js 与 dist/mcp.js）
npm run agent:build
```

构建产物：

- `apps/agent-bridge/dist/cli.js` —— `todo` CLI
- `apps/agent-bridge/dist/mcp.js` —— `todo-mcp` MCP 服务器

---

## 4. 配置环境变量

| 变量 | 是否必需 | 说明 |
|---|---|---|
| `TODO_WEBDAV_URL` | 是 | WebDAV 目录 URL，或完整的 `data.json` URL |
| `TODO_WEBDAV_USER` | 是 | WebDAV 用户名 |
| `TODO_WEBDAV_PASSWORD` | 是 | WebDAV 应用密码（按原样使用，不会 trim） |
| `TODO_AGENT_ID` | 否 | 写入 `updatedBy` 的 Agent 标识，默认 `agent:unknown` |
| `TODO_TIMEZONE` | 否 | 墙钟时间（`YYYY-MM-DD HH:mm`）提醒使用的 IANA 时区，例如 `Asia/Shanghai`；ISO 带偏移和相对时间不需要它 |
| `TODO_MCP_TOKEN` | HTTP MCP | HTTP 模式的 Bearer Token，必须非空 |
| `TODO_HTTP_PORT` | HTTP MCP | HTTP 端口，默认 `8787` |

**目录 vs 完整 URL**：`TODO_WEBDAV_URL` 以 `.json` 结尾时按完整文件使用；否则视为目录，自动拼接 `MacroHardTodo/data.json`。例如：

```text
https://dav.jianguoyun.com/dav/Todo      -> .../Todo/MacroHardTodo/data.json
https://dav.jianguoyun.com/dav/Todo/MacroHardTodo/data.json -> 原样使用
```

Bash：

```bash
export TODO_WEBDAV_URL='https://dav.jianguoyun.com/dav/Todo'
export TODO_WEBDAV_USER='you@example.com'
export TODO_WEBDAV_PASSWORD='<应用密码>'
export TODO_AGENT_ID='agent:hermes'
```

PowerShell：

```powershell
$env:TODO_WEBDAV_URL='https://dav.jianguoyun.com/dav/Todo'
$env:TODO_WEBDAV_USER='you@example.com'
$env:TODO_WEBDAV_PASSWORD='<应用密码>'
$env:TODO_AGENT_ID='agent:hermes'
```

凭据只放在环境变量或服务器密钥管理器中，不要写进仓库、脚本或 `.mcp.json` 的提交版本。

---

## 5. CLI 指南

CLI 的完整命令以 `--help` 为准：

```bash
# 全局安装后可直接使用
todo --help

# 或本地源码构建后运行
node apps/agent-bridge/dist/cli.js --help
```

### 5.1 设置别名（仅源码构建方式需要）

如果通过 `npm install -g macrohard-todo-mcp` 安装，终端已直接提供 `todo` 和 `todo-mcp`，可跳过本节。

Bash：

```bash
alias todo='node /path/to/MacroHardTodo/apps/agent-bridge/dist/cli.js'
```

PowerShell：

```powershell
function todo { node "C:\path\to\MacroHardTodo\apps\agent-bridge\dist\cli.js" @args }
```

> 如果仓库根目录执行过 `npm install`，workspace 也会在 `node_modules/.bin/` 下提供 `todo` 与 `todo-mcp`；用 `npx todo` 也可调用。

### 5.2 命令

**读取**

```bash
todo lists --json                       # 任务列表及 id
todo groups --json                      # 任务分组及 id
todo tasks --json                       # 未完成任务（默认 all）
todo tasks --myday --json               # 我的一天（含今天到期，取决于设置）
todo tasks --today --json               # 今天到期
todo tasks --overdue --json             # 已逾期
todo tasks --completed --json           # 已完成
todo tasks --list list_work --json      # 指定列表
todo tasks --search 周报 --json          # 标题/备注/标签/步骤模糊搜索
todo task <taskId> --json               # 单个任务详情（含步骤）
```

`--myday`、`--today`、`--overdue`、`--completed` 只能四选一。

**创建**

```bash
todo add "交周报" --due tomorrow --time 15:00 --importance high --myday
todo add "买菜" --list list_default --step "牛奶" --step "鸡蛋"
todo add "整理搬家" --due 2026-12-03 --notes "先联系物业" --json
todo add "给妈妈打电话" --remind-in 30m
todo add "赶飞机" --remind "2026-12-02 09:00" --timezone Asia/Shanghai
todo add "开会" --remind 2026-12-02T09:00:00+08:00
```

- 标题是位置参数，含空格时加引号。
- 省略 `--list` 时使用默认列表 `list_default`；若不存在则回退到第一个可用列表。
- `--step` 可重复，用于创建初始步骤。
- `--due` 接受 `today`、`tomorrow`、`YYYY-MM-DD`（本地时区）；`--time` 使用 24 小时制 `HH:mm`。
- `--remind` / `--remind-in` / `--timezone` 用于设置提醒，见下方“提醒”。

**更新**

```bash
todo update <taskId> --due 2026-12-03
todo update <taskId> --title "新的标题" --importance high
todo update <taskId> --due "" --time ""       # 清空截止日期与时间
todo update <taskId> --notes ""               # 清空备注
todo update <taskId> --remind 2026-12-05T09:00:00+08:00
todo update <taskId> --remind-in 2h
todo update <taskId> --no-remind              # 清除提醒
todo complete <taskId>
todo uncomplete <taskId>
```

`update` 处理 `--title`、`--due`、`--time`、`--importance`、`--notes` 以及提醒参数。设置/取消「我的一天」请用 `myday`。

**提醒**

提醒写入任务的 `reminderAt`（epoch 毫秒），由 App 在同步后按本机通知设置调度。

```bash
todo add "水开了" --remind-in 15m                         # 相对时间，无需时区
todo add "赶飞机" --remind "2026-12-02 09:00" --timezone Asia/Shanghai
todo add "会议" --remind 2026-12-02T09:00:00+08:00        # ISO 带偏移，无需时区
todo add "旧历" --remind 1796115600000                    # epoch 毫秒
todo update <taskId> --no-remind                          # 清除
```

| 输入 | 示例 | 需要时区 |
|---|---|---|
| ISO 8601（带偏移或 `Z`） | `2026-12-02T09:00:00+08:00` | 否 |
| epoch 毫秒（数字或数字字符串） | `1796115600000` | 否 |
| 墙钟时间 | `2026-12-02 09:00` 或 `2026-12-02T09:00` | 是（`--timezone` 或 `TODO_TIMEZONE`） |
| 相对时长 | `--remind-in 30m` / `2h` / `1d` | 否 |

- 墙钟时间没有时区会返回 `INVALID_INPUT`，不会写入；请显式传 `--timezone <IANA>` 或设置 `TODO_TIMEZONE`。
- 过去的时间会被拒绝（`INVALID_INPUT`）。
- 提醒距离现在**不足 20 分钟**时会返回 `warnings`：手机可能来不及同步和调度通知。
- `settings.reminderEnabled` 为 `false` 时也会返回 `warnings`：App 不会调度该提醒，但写入仍会成功。
- 只有 `--json` 成功信封会包含 `warnings` 字段（没有警告时省略）。警告不会阻止写入。

**我的一天**

```bash
todo myday <taskId>                    # 默认加入今天
todo myday <taskId> --date tomorrow
todo myday <taskId> --date 2026-12-05
todo myday <taskId> --remove           # 移出「我的一天」
```

**步骤**

```bash
todo step add <taskId> "确认搬家日期"
todo step toggle <taskId> <stepId>
todo step delete <taskId> <stepId>
```

**移动**

```bash
todo move <taskId> --list list_work
```

**删除（墓碑）**

```bash
todo delete <taskId>            # 拒绝执行，并显示任务标题
todo delete <taskId> --yes      # 写入 deletedAt 墓碑
```

删除是软删除（墓碑），会参与合并；不会硬删除远端记录。

**创建列表与分组**

```bash
todo list add "工作" --confirm
todo list add "家务" --group group_home --confirm
todo group add "家庭" --confirm
todo list add "预览" --confirm --dry-run --json   # 只预览，不上传
```

- 名称会被 trim，不能为空，最长 100 个字符。
- 列表/分组名称在未删除的同类实体中必须唯一（不区分大小写）；重复会返回 `INVALID_INPUT`，消息中包含已存在实体的 id。
- `--group <id>` 必须指向一个未删除的分组，否则返回 `NOT_FOUND`。
- 新实体的 `order` 为当前最大 `order + 1`，`updatedBy` 写入 Agent 标识。
- **必须先征得用户同意**：没有 `--confirm` 时命令以退出码 `2` 失败（`USER_DECLINED`），不会发起任何网络请求。`--confirm` 只是策略门槛，CLI 无法证明是人类批准；Agent 必须先向用户说明要创建什么并等待同意。`--dry-run` 同样需要 `--confirm`。
- 本版本不支持列表/分组重命名或删除，也不支持把已有列表移动到分组。

### 5.3 全局参数

| 参数 | 作用 |
|---|---|
| `--json` | 输出稳定 JSON 信封，便于 Agent 解析 |
| `--dry-run` | 只计算变更，不上传 |
| `--agent <name>` | 覆盖 `TODO_AGENT_ID`，写入 `updatedBy` |

预览一次写入（`uploaded` 为 `false`）：

```bash
todo add "预览任务" --due tomorrow --dry-run --json
```

**成功信封**

```json
{
  "ok": true,
  "data": { "id": "task_...", "title": "交周报" },
  "changes": [
    { "action": "task.create", "taskIds": ["task_..."], "details": { "listId": "list_default", "order": 0, "stepCount": 0 } }
  ],
  "uploaded": true,
  "message": "Created task \"交周报\" (task_...)."
}
```

提醒相关的成功写入可能额外带有 `warnings: string[]`（例如距离提醒不足 20 分钟，或 App 中提醒已关闭）。没有警告时该字段省略；警告不会阻止写入。

**错误信封**（`--json` 时写到 stdout，保证流可解析）

```json
{
  "ok": false,
  "error": { "code": "CONFIG_MISSING", "message": "AI todo maintenance requires WebDAV sync. ..." }
}
```

人类可读模式下错误写到 stderr；`CONFIG_MISSING` 会原样打印修复提示，不加错误码前缀。

### 5.4 退出码

| 退出码 | 含义 |
|---|---|
| `0` | 成功 |
| `1` | 未预期错误（`INTERNAL`） |
| `2` | 用法/配置/参数/未找到（`CONFIG_MISSING`、`INVALID_INPUT`、`NOT_FOUND`、`USER_DECLINED`、`CONFIRMATION_UNSUPPORTED`） |
| `3` | 写入冲突（`CONFLICT`） |
| `4` | 远端非法或加密（`REMOTE_INVALID`、`REMOTE_NOT_FOUND`、`ENCRYPTED_OR_INVALID_REMOTE`） |
| `5` | 认证或网络错误（`AUTH_FAILED`、`NETWORK_ERROR`） |

---

## 6. MCP 指南

MCP 服务器默认走 stdio，适合 Claude Code；`--http` 提供带 Bearer Token 的 Streamable HTTP，适合与桥接同机的云端 Agent。

```bash
npx -y macrohard-todo-mcp --help
```

### 6.1 Claude Code（stdio）

在仓库根目录创建/更新 `.mcp.json`（**不要提交真实密码**）：

```json
{
  "mcpServers": {
    "macrohard-todo": {
      "command": "npx",
      "args": ["-y", "macrohard-todo-mcp"],
      "env": {
        "TODO_WEBDAV_URL": "https://dav.jianguoyun.com/dav/Todo",
        "TODO_WEBDAV_USER": "you@example.com",
        "TODO_WEBDAV_PASSWORD": "<应用密码>",
        "TODO_AGENT_ID": "agent:claude-code"
      }
    }
  }
}
```

或使用命令行注册：

```bash
claude mcp add macrohard-todo \
  --env TODO_WEBDAV_URL='https://dav.jianguoyun.com/dav/Todo' \
  --env TODO_WEBDAV_USER='you@example.com' \
  --env TODO_WEBDAV_PASSWORD='<应用密码>' \
  --env TODO_AGENT_ID='agent:claude-code' \
  -- npx -y macrohard-todo-mcp
```

> 若使用本地源码构建，将 `"command": "npx", "args": ["-y", "macrohard-todo-mcp"]` 替换为 `"command": "node", "args": ["/absolute/path/to/MacroHardTodo/apps/agent-bridge/dist/mcp.js"]` 即可。

配置后用 `claude mcp list` 检查连接。每个工具返回的文本是统一的 JSON 信封；失败时 `isError: true` 且信封里带 `error.code`。

### 6.2 MCP 工具

| 工具 | 参数 |
|---|---|
| `todo_list_lists` | 无 |
| `todo_list_groups` | 无 |
| `todo_create_list` | `name`、`groupId?`（创建前通过 elicitation 让用户确认） |
| `todo_create_group` | `name`（创建前通过 elicitation 让用户确认） |
| `todo_list_tasks` | `filter?: "all" \| "myDay" \| "today" \| "overdue" \| "completed"`（默认 `all`，仅未完成）、`listId?`、`search?` |
| `todo_get_task` | `id` |
| `todo_create_task` | `title`、`listId?`、`notes?`、`dueDate?`、`dueTime?`、`importance?: "normal" \| "high"`、`myDay?: boolean \| "YYYY-MM-DD"`、`steps?: string[]`、`reminderAt?: string \| number`、`reminderInMinutes?: number`、`timeZone?: string` |
| `todo_update_task` | `id`，以及 `title?`、`notes?`（可为 `null`）、`dueDate?`（可为 `null`）、`dueTime?`（可为 `null`）、`importance?`、`myDay?: "YYYY-MM-DD" \| "today" \| "tomorrow" \| null`、`reminderAt?: string \| number`、`reminderInMinutes?: number`、`clearReminder?: boolean`、`timeZone?: string` |
| `todo_complete_task` | `id`、`completed?: boolean`（默认 `true`） |
| `todo_set_my_day` | `id`、`date: "YYYY-MM-DD" \| "today" \| "tomorrow" \| null` |
| `todo_add_step` | `taskId`、`title` |
| `todo_toggle_step` | `taskId`、`stepId` |
| `todo_delete_step` | `taskId`、`stepId` |
| `todo_move_task` | `id`、`listId` |
| `todo_delete_task` | `id`、`confirm: true`（必填） |

`todo_delete_task` 必须显式传 `confirm: true`，否则返回 `INVALID_INPUT` 且不写入。

`todo_create_list` / `todo_create_group` 在读取远端之前先调用 MCP `elicitation/create` 表单，要求用户在客户端里确认。只有用户选择接受并勾选 `confirm` 时才创建：

- 用户拒绝或取消 → `USER_DECLINED`，不会发起任何 WebDAV 请求。
- 客户端不支持 elicitation 或调用失败 → `CONFIRMATION_UNSUPPORTED`，同样不会创建或请求远端。
- 名称规则与 CLI 相同：trim、非空、≤100 字符、未删除实体中不区分大小写唯一；未知 `groupId` 返回 `NOT_FOUND`。错误消息会带上已存在实体的 id。

因此 Claude Code（stdio）和支持 elicitation 的 HTTP 客户端会自动弹出确认；不支持 elicitation 的客户端无法通过 MCP 创建列表/分组，只能在 App 中创建，桥接不会退回“静默创建”。

提醒字段与 CLI 相同：`reminderAt` 接受带偏移的 ISO、epoch 毫秒或 `YYYY-MM-DD HH:mm`（墙钟时间需要 `timeZone` 或 `TODO_TIMEZONE`）；`reminderInMinutes` 为相对分钟数；`clearReminder: true` 清除提醒。成功信封在需要时带 `warnings: string[]`。

### 6.3 HTTP 模式（云端 Agent）

```bash
export TODO_MCP_TOKEN='<随机长字符串>'
export TODO_HTTP_PORT=8787
node apps/agent-bridge/dist/mcp.js --http
```

- 默认绑定 `127.0.0.1:8787`，支持 `POST`、`GET`、`DELETE`。
- 所有请求必须带 `Authorization: Bearer $TODO_MCP_TOKEN`，缺失或错误返回 `401`。
- **有状态会话**：初始化请求（`initialize`，无 `Mcp-Session-Id`）会创建会话，响应头返回 `Mcp-Session-Id`；后续请求必须带上该头，未知/过期会话返回 `404`。这里保留双向 SSE，因此服务端可以在工具调用中途发送 `elicitation/create`，HTTP 客户端也能确认创建列表/分组。
- 无 TLS。远程访问请放在反向代理/VPN 之后，由代理负责 TLS 与额外鉴权；绑定回环地址时，代理必须与桥接在同一台机器。
- 停服：`Ctrl+C`。

MCP 客户端配置示例（HTTP）：

```json
{
  "mcpServers": {
    "macrohard-todo": {
      "type": "http",
      "url": "http://127.0.0.1:8787/mcp",
      "headers": { "Authorization": "Bearer ${TODO_MCP_TOKEN}" }
    }
  }
}
```

### 6.4 示例提示词

- “整理今天逾期的任务，把它们加入「我的一天」。”
- “为「搬家」这个任务拆成三步：联系物业、打包书籍、预约搬家公司。”
- “明天下午三点提醒我交周报。”（用 `reminderAt`/`reminderInMinutes` 设置提醒；若设的是墙钟时间，先确认用户时区，例如 `Asia/Shanghai`）

---

## 7. Hermes / OpenClaw（云端）

云端 Agent 只要有 shell，就能直接使用 CLI：

```bash
export TODO_WEBDAV_URL='https://dav.jianguoyun.com/dav/Todo'
export TODO_WEBDAV_USER='you@example.com'
export TODO_WEBDAV_PASSWORD='<应用密码>'
export TODO_AGENT_ID='agent:hermes'

node /opt/macrohard-todo/apps/agent-bridge/dist/cli.js tasks --overdue --json
```

建议：

- 把构建后的 `dist/` 与 Node 20 一起部署到服务器；无需安装仓库其他依赖。
- 用 `--json` 读取结果，用退出码判断成功/失败。
- 如果 Agent 支持 MCP，优先注册 `apps/agent-bridge/dist/mcp.js`（同机 stdio）或上述 HTTP 端点。
- 凭据放进服务器的 secret manager，不要硬编码在 Agent 的提示词或脚本中。

---

## 8. Agent 规则

这些规则同时写在 [AGENTS.md](../AGENTS.md) 和 [todo-maintenance 技能](../.claude/skills/todo-maintenance/SKILL.md) 中。

1. **先读后写**：每次修改前先运行 `todo tasks --json`（或 MCP `todo_list_tasks`）确认任务 id、标题和当前字段；创建前先 `todo lists --json` 确认列表 id。
2. **禁止直接编辑 JSON**：只能通过 CLI/MCP 写入。不要修改本地 `todo-data.json`，也不要手工改远端 `data.json`。
3. **删除前必须确认**：先向用户说明将删除哪个任务，得到同意后再用 `--yes` 或 `confirm: true`。
4. **创建列表/分组前必须确认**：MCP 会通过 elicitation 自动询问；CLI 必须先向用户说明要创建的名称（以及所属分组），得到同意后才能加 `--confirm`。没有 `--confirm` 会被拒绝且不发起网络请求。
5. **不要碰用户正在编辑的任务**：合并是实体级 last-writer-wins，同一任务并发编辑可能丢失字段。Bulk 操作请拆小、按任务逐个提交。
6. **不要修改设置**：桥接保证不改 `settings`、`deviceId`、`lastSyncAt`，Agent 也不要尝试修改它们。
7. **提醒要带时区并预留 20–30 分钟**：可以设置 `reminderAt`。墙钟时间（`YYYY-MM-DD HH:mm`）必须带 `--timezone` 或 `TODO_TIMEZONE`；ISO 带偏移和相对时长无需时区。手机端要先同步才会调度本地通知；提醒距离现在**不足 20 分钟**时会收到 `warnings`（建议预留 20–30 分钟），请把这些警告如实转告用户。
8. **遇到 `CONFIG_MISSING` 直接告诉用户**：把原文提示转述给用户，指引其在 **设置 → WebDAV 多端同步** 启用并配置。
9. **回报变更摘要**：使用返回信封中的 `changes` 与 `message`，告诉用户改了哪些任务、是否已上传。

---

## 9. 安全

- 使用**限定范围的 WebDAV 应用密码**（坚果云：账户信息 → 安全选项 → 添加应用密码），不要使用主密码。
- 凭据只放在环境变量或服务器密钥管理器中；不要提交、不要写进提示词、不要放进仓库内脚本。
- 错误信息会自动隐藏 URL 中的用户名/密码，但日志仍可能包含服务器地址，注意脱敏。
- 当前版本**不支持端到端加密**：远端必须是明文 JSON。加密或非 JSON 文档会返回 `ENCRYPTED_OR_INVALID_REMOTE`。
- HTTP MCP 用长随机 Token，仅绑定回环；远程部署必须套 TLS 反向代理/VPN。

---

## 10. 限制与同步延迟

- **合并粒度**：实体级 last-writer-wins；同一任务/步骤的并发修改可能互相覆盖，没有字段级合并。
- **时钟**：`updatedAt` 使用运行桥接的服务器时间；请开启 NTP。桥接写入采用 `max(now, previous.updatedAt + 1)`，但跨客户端仍依赖时钟。
- **同步延迟**：
  - 桌面端：每 60 秒检查，`lastSyncAt` 超过 5 分钟才同步（约 5 分钟）。
  - 手机端前台：超过 60 秒会同步；后台任务约 15 分钟（由系统调度，不保证）。
  - 没有即时推送；Agent 写入后，手机/PC 需要各自完成一次同步。
- **不提供**：附件、列表/分组重命名或删除、列表在分组间移动、主题、Microsoft Graph、端到端加密、字段级合并。
- **任务与结构操作**：读取列表/分组/任务，创建/更新/完成/删除任务，创建列表（可放入分组）/分组（需确认），设置「我的一天」，设置/清除提醒，步骤增删改，移动任务。
- **提醒调度依赖同步**：桥接只写入 `reminderAt`；桌面/手机同步后由 App 按本机通知设置调度。提醒距离现在不足 20 分钟或 App 关闭提醒时会返回 `warnings`，不保证准时。
- 删除是墓碑，保留一段时间后由合并逻辑清理。
- 完成重复任务会自动创建下一次实例（与 App 行为一致）。

---

## 11. 故障排查

| 错误码 | 退出码 | 典型原因 | 处理 |
|---|---|---|---|
| `CONFIG_MISSING` | 2 | 未设置 WebDAV 环境变量，或 URL 非 http(s) | 在 App **设置 → WebDAV 多端同步** 启用并配置，然后设置三个 `TODO_WEBDAV_*` 环境变量 |
| `AUTH_FAILED` | 5 | 用户名/密码错误，或用了主密码 | 使用 WebDAV **应用密码**；核对 `TODO_WEBDAV_USER` 与 `TODO_WEBDAV_PASSWORD` |
| `NETWORK_ERROR` | 5 | 网络不通、DNS、超时（30s）、服务器返回非 2xx | 检查网络、代理、URL；确认服务器可访问 |
| `REMOTE_NOT_FOUND` | 4 | 远端还没有 `data.json`，或文档为空 | 打开 App 同步一次创建文档，再重试 |
| `REMOTE_INVALID` | 4 | URL 指向了错误文件，文档缺少 `lists`/`tasks` | 核对 `TODO_WEBDAV_URL` 是否为 Todo 文档 |
| `ENCRYPTED_OR_INVALID_REMOTE` | 4 | 远端是旧的加密文档或损坏的 JSON | 当前版本不支持加密且 UI 不提供加密开关；让 App 重新同步一次明文文档，或核对 URL 是否指向正确的 `data.json` |
| `CONFLICT` | 3 | 两次 412，其他客户端同时写入 | 重新读取后重试；拆小写入频率 |
| `NOT_FOUND` | 2 | 任务/列表/步骤 id 不存在或已删除 | `todo tasks --json`、`todo lists --json` 重新获取 id |
| `INVALID_INPUT` | 2 | 参数错误、缺标题、删除未确认、日期/时间/提醒格式错误、提醒已过去、墙钟提醒缺少时区、列表/分组重名或名称非法 | 按提示修正；日期用 `today`/`tomorrow`/`YYYY-MM-DD`，时间用 `HH:mm`；提醒用 ISO 带偏移、epoch 毫秒、`YYYY-MM-DD HH:mm` + `--timezone`，或 `--remind-in 30m` |
| `USER_DECLINED` | 2 | 用户拒绝/取消了创建，或 CLI 缺少 `--confirm` | 先询问用户；MCP 会弹 elicitation，CLI 经用户同意后加 `--confirm`。不会发起或写入任何数据 |
| `CONFIRMATION_UNSUPPORTED` | 2 | MCP 客户端不支持 elicitation，无法获得用户确认 | 换用支持 elicitation 的客户端（Claude Code stdio），或在 App 中手动创建列表/分组 |
| `INTERNAL` | 1 | 未预期错误 | 保留完整错误信息并检查桥接日志 |
| `UNAUTHORIZED` | HTTP 401 | HTTP MCP 缺少/错误 Bearer Token | 设置 `TODO_MCP_TOKEN` 并在请求头带 `Authorization: Bearer <token>` |

**手机看不到修改？** 先确认桥接返回 `uploaded: true`，再在手机上打开 App 等待前台同步（>60 秒）或后台任务（约 15 分钟）。桌面端同理（约 5 分钟）。

**用 JSON 验证连通性**：

```bash
todo lists --json
todo tasks --json
```

---

## 12. 验证

最小验证：

```bash
node apps/agent-bridge/dist/cli.js tasks --json
```

预期（退出码 `0`，stdout 为单个 JSON 对象）：

```json
{
  "ok": true,
  "data": [
    {
      "id": "task_...",
      "listId": "list_default",
      "title": "交周报",
      "completed": false,
      "importance": "normal",
      "myDay": null,
      "steps": [],
      "createdAt": 1764600000000,
      "updatedAt": 1764600000000,
      "updatedBy": "agent:hermes",
      "order": 0
    }
  ],
  "changes": [
    {
      "action": "task.list",
      "taskIds": ["task_..."],
      "details": { "filter": "all", "count": 1 }
    }
  ],
  "uploaded": false,
  "message": "Found 1 task."
}
```

写入验证：

```bash
todo add "桥接验证" --due tomorrow --myday --json
todo tasks --myday --json
todo delete <新任务id> --yes --json
```

确认 `uploaded` 为 `true`，再在桌面/手机同步后核对任务出现与消失。

未配置 WebDAV 时的预期：

```bash
node apps/agent-bridge/dist/cli.js tasks --json; echo "exit=$?"
# {"ok":false,"error":{"code":"CONFIG_MISSING","message":"AI todo maintenance requires WebDAV sync. ..."}}
# exit=2
```
