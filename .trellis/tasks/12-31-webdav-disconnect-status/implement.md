# 执行与验证计划

本记录在用户确认建任务后补写，代码已修改，尚未提交。以下路径均相对仓库根目录。

- [x] 核对原 Beta 的断开路径和异常截图。原包 HTTP 请求被 Android 拦截，5,000 条历史任务来自 JSON 导入。
- [x] 在 `packages/core/tests/realtime-sync.test.ts` 复现断开后错误残留及重连后旧请求返回 429，修复共享状态与异步回写。
- [x] 在移动端适配器识别明文拦截错误，补充双语提示及 `tests/webdav-conditional.test.ts` 回归用例。
- [x] 运行 `node_modules/.bin/vitest run packages/core/tests/realtime-sync.test.ts tests/webdav-conditional.test.ts`。共享状态修复前 2 项失败，修复后 19 项通过。证据见 `.test-artifacts/beta441/regression-before.log`、`regression-after.log`。
- [x] 运行 `git diff --check` 和 `npm run verify -- --coverage`。85 个测试文件、717 项 Vitest、32 项 Rust 测试通过，行覆盖率 92.69%。详见 `.test-artifacts/beta441/verify-fix.log`。
- [x] 用包含修复的 Android Release 构建在独立实例复测。通过 HTTP 触发拦截，检查中英文提示，分别取消、确认断开，检查同步页、设置页及首页，无需重启。保留截图与脱敏日志。
- [x] 使用隔离的可信 HTTPS WebDAV 测试服务验证重连、无变化轮询 304、编辑上传及任务完整性。不要使用真实用户账号。

验收时区分原包证据和修复后结果。若出现同步回归，暂停发布，按共享状态及移动错误映射两部分分别排查并撤回对应代码与测试，无需回滚用户数据。

## 2026-12-31 修复后验收

使用 MuMu 2 临时 Android 15 x86_64 实例，从工作区构建本地 Release，沿用工程调试签名。生成工程版本仍为 0.4.3，通过临时 Gradle 脚本对齐 0.4.4-beta.1，未覆盖 GitHub 草稿。证据保存在忽略目录 `.test-artifacts/davfix/`。

- `fixed.apk` 沿用原网络策略。中文取消断开保留错误，确认后同步页清空、设置显示未配置、首页异常消失，进程号 3045 未变。英文同样显示 HTTPS 指引，确认后恢复未配置。见 `rejected.png`、`canceled.png`、`cleared.png`、`settings.png`、`home.png`、`enblocked.png`、`enafter.png`、`enhome.png` 和 `pid.txt`。
- `localtls.apk` 仅用于隔离测试，额外信任 localhost 的临时证书，不可分发。两个 APK 内 JS 哈希相同，见 `bundle-sha256.txt`。本地合成 WebDAV 服务首次下载后断开再连显示已是最新。无变化 GET 304，新增及加星均 PUT 201，服务端 5000 条已完成和 1 条高重要性任务，冷启动加载 5001 条耗时 83 ms。见 `requests.log`（首条为宿主机探测）、`counts.json`、`remote.json`、`cold.png` 和 `https.txt`。不覆盖公网证书链或第三方服务鉴权。
- 经系统分享接收 `http.txt` 和 `https.txt`，未检出测试地址、凭据及任务标题。已关闭服务，清除临时实例、临时私钥和默认 APK 输出目录中的测试证书包。
