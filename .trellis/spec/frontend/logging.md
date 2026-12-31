# Logging & Observability Specification

> Executable logging contract shared across `@macrohard-todo/core`, Desktop (WebView + Rust/Tauri), Mobile (Expo/RN), and Agent Bridge (`macrohard-todo-mcp`).

---

## 1. Scope / Trigger

Apply this spec whenever adding or modifying:
- Error handling, catch blocks, startup/shutdown hooks, or background jobs
- Network/WebDAV/Microsoft Graph I/O, local storage/backups, or encryption paths
- CLI / MCP diagnostics (`apps/agent-bridge`)
- Any new Tauri command or platform adapter method

---

## 2. Signatures

### Core (`packages/core/src/logging/logger.ts`)
```ts
export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";
export type ActiveLogLevel = Exclude<LogLevel, "silent">;

export interface LogEntry {
  timestamp: string; // ISO-8601 UTC
  level: ActiveLogLevel;
  scope: string;
  message: string;
  meta?: Record<string, unknown>;
}

export type LogSink = (entry: LogEntry) => void;

export function createLogger(scope: string): Logger;
export function configureLogger(options: { level?: LogLevel; sink?: LogSink }): void;
export function setLogLevel(level: LogLevel): void;
export function setLogSink(sink: LogSink): void;
export function resetLogger(): void;
export function redactLogText(text: string): string;
export function sanitizeLogMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined;
export function formatLogError(err: unknown): string;
export function formatLogLine(entry: LogEntry): string;
export function formatDiagnosticLine(entry: LogEntry, includeHeader?: boolean): string;
export function parseLogLevel(raw: string | undefined | null, fallback?: LogLevel): LogLevel;
```

### Desktop Rust (`apps/desktop/src-tauri/src/logging.rs`) & IPC (`apps/desktop/src/adapter/api.ts`)
```rust
pub(crate) fn set_app_dir(dir: PathBuf);
pub(crate) fn install_panic_hook();
pub(crate) fn info(app: Option<&AppHandle>, scope: &str, message: &str);
pub(crate) fn warn(app: Option<&AppHandle>, scope: &str, message: &str);
pub(crate) fn error(app: Option<&AppHandle>, scope: &str, message: &str);

#[tauri::command]
pub fn log_write(app: AppHandle, level: String, scope: String, message: String);

#[tauri::command]
pub fn log_file_path(app: AppHandle) -> String;
```
```ts
api.logWrite(level: string, scope: string, message: string): Promise<void>;
api.logFilePath(): Promise<string>;
```

### Agent Bridge (`apps/agent-bridge/src/logger.ts`)
```ts
export function initBridgeLogger(
  env?: Record<string, string | undefined>,
  stderr?: (line: string) => void,
): LogLevel;
export function createBridgeLogger(scope: string): Logger;
```

---

## 3. Contracts

### Canonical Line Format
- **TypeScript (`formatLogLine`)**: `[YYYY-MM-DDTHH:mm:ss.sssZ] [LEVEL] [scope] message {metaJson}`
- **Rust (`logging.rs`)**: `[UTC RFC3339] [LEVEL] [scope] message`
- **Scope naming**: dot-separated `layer.module` lowercase identifiers:
  - `core.store`, `core.sync`
  - `desktop.runtime`, `desktop.tray`, `desktop.sync`
  - `rust.startup`, `rust.runtime`, `rust.panic`, `rust.storage`, `rust.sync`
  - `mobile.storage`, `mobile.sync`, `mobile.notifications`
  - `bridge.cli`, `bridge.mcp`, `bridge.remote`

### Log Levels & Semantics

| Level | When to Use | Default Active |
| --- | --- | --- |
| `debug` | High-frequency or expected environment fallbacks (e.g. browser-preview IPC miss, haptics unavailable, detailed request traces) | Dev (`import.meta.env.DEV`) or `TODO_DEBUG=1` |
| `info` | Key lifecycle milestones (startup complete, sync finished, backup pruned) | Desktop/Mobile prod |
| `warn` | Recoverable degradation (tray/hotkey conflict, attachment sync failure, daily backup copy failed, WebDAV transient error) | All environments; forwarded to Desktop `logs/app.log` |
| `error` | Unhandled exception, corrupt `todo-data.json`, persistence failure, fatal runtime/panic | All environments; forwarded to Desktop `logs/app.log` |
| `silent` | Test isolation or explicit suppression | Opt-in only (`TODO_LOG_LEVEL=silent`) |

### Persistence, Rotation & Platform Routing
- **Desktop (Tauri)**:
  - Active file: `<app_data_dir>/logs/app.log` (Windows: `%APPDATA%\com.macrohardtodo.app\logs\app.log`; macOS: `~/Library/Application Support/com.macrohardtodo.app/logs/app.log`; Linux: `~/.local/share/com.macrohardtodo.app/logs/app.log`).
  - Rotation: thread-safe (`Mutex`) size rotation at **512 KB** (`app.log` → `app.log.1`), retaining at most 2 files (~1 MB ceiling). Never truncate-to-zero and discard recent diagnostics.
  - WebView bootstrap (`initDesktopLogger` in `apps/desktop/src/main.tsx`) forwards `info`/`warn`/`error` to `api.logWrite` and attaches global `window` `error` & `unhandledrejection` handlers.
- **Agent Bridge (CLI & MCP)**:
  - **MUST write strictly to `stderr`**, never `stdout`. MCP stdio transport owns `stdout` for JSON-RPC frames; a single stray log line on `stdout` breaks MCP clients.
  - Env vars: `TODO_LOG_LEVEL=debug|info|warn|error|silent` (highest priority), `TODO_DEBUG=1|true` (sets `debug`), default `warn`.
- **Mobile**:
  - Initialize mobileLogger at application and background entry. Queue info/warn/error in the private logs directory, rotating app.log to app.log.1 at 512 KiB. A best-effort synchronous fatal JS marker is folded into the next startup. OS kills and native crashes may leave no final entry.

### User diagnostics

- Use static event messages and scopes. Put operational values in meta. formatDiagnosticLine filters metadata by field and type before writing to files or bridge stderr. Add new fields with privacy regression tests. Never interpolate task data, paths, URLs, user IDs, credentials or exception text into messages.
- Use a temporary syncId to correlate attempts, stages, durations in milliseconds and storage outcomes. Avoid logging routine 304 polls. A missing terminal event alone does not identify a crash.
- Settings → About exports both generations in chronological order on explicit request. Desktop uses a native save dialog, mobile uses the system share sheet. No automatic upload. Include app version and platform. Never include backups or device identifiers.
- For diagnosis, obtain the incident time and time zone, find the corresponding UTC entries and follow the syncId through storage. Check nearby runtime delays, startup events and failures. Treat logs as private even after filtering.

---

## 4. Validation & Redaction Matrix

| Threat / Condition | Required Behavior |
| --- | --- |
| URL with embedded credentials (`https://user:pass@host/path`) | Strip `user:pass@` → `https://host/path` in both TS (`redactLogText`) and Rust (`redact_sensitive`) |
| `Bearer <token>` or `Basic <base64>` in strings | Replace token payload with `[REDACTED]` |
| Sensitive metadata keys (`password`, `passphrase`, `secret`, `token`, `accessToken`, `refreshToken`, `authorization`, `cookie`, `apiKey`, `privateKey`, `credential`) | Recursively replace value with `"[REDACTED]"` |
| Multiline message / CR-LF injection (Rust file log) | Replace `\r` and `\n` with spaces so each entry remains strictly one line |
| Circular objects or deep nesting in `meta` | Cap depth at 4 (`"[MaxDepth]"`) and replace cycles with `"[Circular]"` |
| Oversized string payload | Truncate at 500 chars (TS meta) / 2000 chars (Rust line) with `...[truncated]` |
| Sink throws (disk full / IPC unavailable in browser preview) | Swallow inside logger — logging MUST NEVER crash or alter business control flow |

---

## 5. Good / Base / Bad Cases

- **Good**: `log.warn("WebDAV upload failed", { status: 401, syncId })` — scoped, structured, credentials stripped automatically, zero secrets in output.
- **Base**: Browser preview mode where Tauri IPC is absent — `api.logWrite(...).catch(() => {})` silently degrades while console still logs.
- **Bad**:
  - `console.log("Syncing with", url, password)` → leaks plaintext password and bypasses level/sink/redaction controls.
  - `process.stdout.write("debug: ...")` inside `apps/agent-bridge` → corrupts MCP stdio JSON-RPC stream.
  - Bare `.catch(() => {})` on persistence, corrupt-file recovery, or backup paths → hides silent data loss.

---

## 6. Tests Required

| Suite | File | Assertion Points |
| --- | --- | --- |
| Core logger | `packages/core/tests/logger.test.ts` | Level filtering & `silent` mode; URL credential + Bearer/Basic redaction; recursive sensitive-key redaction & circular handling; string truncation; sink error isolation; canonical formatting & `parseLogLevel` |
| Agent bridge logger | `apps/agent-bridge/tests/logger.test.ts` | Default `warn` level; stderr-only sink output; credential redaction; `TODO_DEBUG=1` and `TODO_LOG_LEVEL` precedence |
| Rust logger | `apps/desktop/src-tauri/src/logging.rs` (`#[cfg(test)]`) | URL + Bearer + Basic redaction; level normalization & newline stripping; structured line format; rotation creating `app.log.1` when size limit reached |

---

## 7. Wrong vs Correct

### Wrong
```ts
// Bypasses redaction, leaks credentials, pollutes MCP stdout, or swallows storage failures
console.error("Sync failed for", url, password, err);
await FileSystem.copyAsync({ from: DB_PATH, to: backupTarget }).catch(() => {});
```

### Correct
```ts
import { createLogger, formatLogError } from "@macrohard-todo/core";

const log = createLogger("mobile.storage");
await FileSystem.copyAsync({ from: DB_PATH, to: backupTarget }).catch((err) => {
  log.warn("Daily backup copy failed", { error: formatLogError(err) });
});
```

### Android process exits

On user export, Android API 30+ may provide up to five abnormal exits from the last 32 records for this package. Include UTC time, category and last sampled PSS/RSS in KiB only. Do not fetch descriptions or native traces. An empty history does not rule out a crash.

## 8. 诊断覆盖验收规范

### 适用范围与接口

覆盖桌面、移动、核心业务和桥接程序。新增功能、故障修复、存储或协议变化必须同步评估诊断场景。统一使用 `createLogger(scope)`，通过 `formatDiagnosticLine(entry, includeHeader?)` 过滤。Rust 使用 `logging`，CLI/MCP 诊断只进 stderr。

### 事件契约

- 采用固定事件名，UTC 时间、模块、级别。异步流程以短期 `operationId` 或 `syncId` 关联，记录开始、阶段、耗时、结果或失败原因。同步落盘单独验收。失败后启用兜底时，记录兜底结果。
- 任务操作只记录操作类别、结果、数量及进程内临时引用。不得记录稳定实体 ID、标题、备注、搜索词、地址、凭证、附件名或异常原文。禁止逐键、逐条同步和无变化轮询刷日志。界面只保留页面类别。
- 持久化和导出验证必须检查过滤后的行。只在控制台打印、原始事件里有字段但导出丢失、或只弹 Toast 均不算通过。重复故障应限频。系统接受通知请求不代表用户收到通知。

### 验收矩阵与门禁

`scripts/diagnostic-reporter.mjs` 注册场景，测试名中的唯一编号绑定真实执行结果。分业务、异常、流程、故障注入统计，每组通过率为实际通过项除以登记项。前三组目标 100%，故障注入目标至少 95%。所有已登记回归必须通过，任何缺失、跳过、重复、未登记编号都要修复。不得用日志库行覆盖率代替。分母只代表登记范围，不推算全应用线上故障识别率。

| 范围 | 必要证据 | 不足以判断的情况 |
| --- | --- | --- |
| 任务、重复、列表 | 操作类别，匿名引用或影响数量，后继处理结果 | 不还原正文或跨重启身份 |
| 启动、落盘、迁移 | 读取或保存结果、异常类别、兜底结果、导入导出格式 | 文件选择取消不当成失败 |
| WebDAV | 请求阶段、重试、耗时、合并统计、提交及保存 | 无上报不能直接推断崩溃 |
| 通知、小组件 | 权限、调度或队列处理结果，调用失败 | 操作系统最终投递需设备验证 |
| 平台和运行时 | 路由类别、阻塞、异常退出、轮转、导出或 stderr | 原生退出历史受系统支持限制 |

### 新增与回归

在业务边界注入可控故障，以唯一私密字符串做反例，断言实际日志能辨认阶段和结果且不含私密值。用 `npm run verify` 检查矩阵和静态规则。不能自动验证的系统对话框、进程被杀、操作系统投递仍按设备验收并单独披露。空处理仅允许有明确理由的非关键平台能力降级，注明原因，禁止吞掉保存、备份或同步异常。

错误示例 `console.error(task.title, err)`。正确示例 `log.warn("Task save failed", { operationId, error: formatLogError(err) })`。静态扫描只验证代码模式，不能替代故障注入。

### 场景台账与维护

| 编号前缀 | 测试文件 | 诊断问题 |
| --- | --- | --- |
| D-STORE | `packages/core/tests/store-diagnostics.test.ts` | 任务状态变更、后继、清单迁移、导入导出、落盘兜底、自动清理、启动恢复 |
| D-SYNC | `packages/core/tests/sync-diagnostics.test.ts` | 任务合并胜出统计、超时、坏数据、412 再次冲突 |
| D-FLOW | `packages/core/tests/realtime-sync.test.ts` | 同步到落盘的关联、304 降噪、传输与解析失败 |
| D-MOBILE | `apps/mobile/tests/mobile-events.test.ts` | 权限、调度失败与恢复、小组件队列、页面类别 |
| D-FILES | `tests/mobile-logs.test.ts` | 轮转、写入异常、退出记录和旧版降级 |
| D-DESKTOP | `apps/desktop/tests/diagnostic-logger.test.ts` | 持久化转发、组件通信限频、通知和更新失败分类 |
| D-BRIDGE | `apps/agent-bridge/tests/logger.test.ts` | 独立 stderr 与隐私 |

每个测试用 `[D-模块-序号]` 开头。新增编号时在 `matrix` 的适用组登记，同一编号可覆盖多个维度，不能直接把各组相加。`injection` 表示自动化模拟故障后关键证据可被断言，其中包含边界函数和原始事件层测试；不等同于匿名人工排障或实际设备复现。`taskRef` 为单个 Store 内的临时序号，最多保留最近分配的 512 个映射，重启或淘汰后不能跨记录推断同一任务。`remoteDeleted` 等统计只反映任务级别合并选择，在重复实例去重和过期墓碑清理之前计数。

本地单独执行 `node scripts/check-diagnostics.mjs` 和 `node scripts/test-diagnostics.mjs` 可检查规则及反例。扫描范围是 core、桌面、移动、桥接的 TS/JS 源目录；不覆盖 Rust、Kotlin 或完整数据流。对固定枚举变量，审阅全部赋值后方可加 `/* fixed-events */`。静态检查只对常见日志调用、直接 console 调用及空异常处理生效。原生层通过其专用测试与设备验收补足。
