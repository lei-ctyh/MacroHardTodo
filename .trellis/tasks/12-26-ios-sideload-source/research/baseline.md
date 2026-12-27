# 一期调研记录 · 2026-12-26

## 已核实的仓库事实

- 基线 master `902243a`。GitHub Pages API 返回 `https://lei-ctyh.github.io/MacroHardTodo/`，发布方式为 Actions。下文设计中的软件源路径尚未上线。
- `.github/workflows/release.yml:61-118,319-337,389-402` 创建或复用草稿、上传 `MacroHard-Todo_${VER}_ios_unsigned.ipa`，最终生成 SHA256SUMS.txt。工作流结束不能视作发布。独立 mobile-release.yml 的临时文件和 mobile-build.yml 开发包不参与。
- `.github/workflows/pages.yml:1-26,43-71` 仅在指定路径变动或人工触发后重新组装整个 _site，包括 demo、截图、logo 及部分官网文件。未复制 Markdown 文档，也未按 release 事件重建。不能另部署一个只包含 JSON 的 Pages 站点。
- `website/index.html:1031,1060-1062,1121-1126` 包含 iOS 卡片及 FAQ，`website/app.js:841-856` 根据 releases/latest 改写下载链接。官网教程沿用 data-href-en / data-href-zh，文档源为 docs/ios-sideload.md 与 docs/ios-sideload.zh-CN.md。
- `apps/mobile/app.config.ts` 上的版本可能处于 Beta 开发期。已检查本地独立构建与正式发布并非同一版本，不能从工作区推测发布资产信息。

## 真实正式版样本

通过 gh 读取 [v0.4.2](https://github.com/lei-ctyh/MacroHardTodo/releases/tag/v0.4.2) 并在内存解析公开 IPA，未执行包内代码。包名 MacroHard-Todo_0.4.2_ios_unsigned.ipa，13,687,096 字节，计算所得 SHA-256 与 Release API digest 一致。

`4c4a2e9d59bc4154ecf29516f0a7e109254177eae438ef0cd870995d356c5b21`

主包 com.macrohardtodo.app，短版本 0.4.2，构建号 6，MinimumOSVersion 16.4，未发现 appex。Info.plist 存在 NSCameraUsageDescription、NSFaceIDUsageDescription、NSMicrophoneUsageDescription 和 NSPhotoLibraryUsageDescription。声明不等于实际调用，也不能据此断定无 entitlements。实施时核实各权限来源和签名后客户端验证结果。以上值仅作样本，禁止硬编码为最新版本。

## 真实 Beta 版本样本

已读取两个公开预发布的 IPA，SHA-256 与对应 SHA256SUMS.txt 一致。另核对本地独立构建。三者的 Bundle ID 都是 `com.macrohardtodo.app`，构建号都是 `6`，最低系统都是 iOS 16.4。

| 来源 | 包内短版本 | SHA-256 |
| --- | --- | --- |
| [公开 beta.1](https://github.com/lei-ctyh/MacroHardTodo/releases/tag/v0.4.3-beta.1) · 13,686,851 字节 | 0.4.3-beta.1 | `14f93e7a4cbfe64cb022369cd100878f429a3234c40037fb6129289000a8cc29` |
| [公开 beta.2](https://github.com/lei-ctyh/MacroHardTodo/releases/tag/v0.4.3-beta.2) · 13,687,529 字节 | 0.4.3-beta.2 | `b5283d7380e97dcca5f308942d8220ae84e93f6e3fbfc6ed261fcde48427f565` |
| 独立构建 `dist/ios/902243a/MacroHardTodo-release-unsigned.ipa` | 0.4.3-beta.2 | `ceb71abbbcbe0c0ff3739515c3ca736631d316661ee69e7aad1ecab8b206dcb6` |

按下方 AltStore 更新规则，客户端取列表首个兼容版本与已安装版本比较，短版本或构建号有差异即可识别，不按日期判断。公开 beta.1 和 beta.2 适合做升级试验。独立包与公开 beta.2 文件不同但版本和构建号相同，不能依赖重新上传触发更新。SideStore 对这两个包的更新提示和两客户端同时订阅同标识应用的行为均待实机验证。

## 公开测试包分发依据 · 2026-12-27

- `.github/workflows/mobile-release.yml:5-16,49-104` 仅手动构建，上传独立 IPA 前已检查 iOS 16.4。`.github/workflows/release.yml:3-14,61-86` 由 v* 标签或手动发版触发并创建草稿。保留这两条路径。专用公开 Beta 复用前者的构建步骤，不触发后者。
- [GitHub Actions 产物下载](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)要求登录并有读取权限，且有保留期限。只用作同一次运行内的交接。选用 Pages 的固定 HTTPS 路径分发无标签测试包，不要求每次创建单独的 GitHub Pre-release。
- [Pages 使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)列出站点最大 1 GB、每月软带宽限制 100 GB。当前两份 Beta 样本合计约 27.4 MB。整站发布前需检查总大小，监控公开下载量，正式包仍在 Releases。选择 Pages 的代价是每次整站重建都要保留之前发布的有效测试文件。
- [复用工作流](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows)允许同仓库 workflow_call。[并发控制](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)中 queue: max 可保留多个待运行任务，不能同时开启 cancel-in-progress: true。现有 pages.yml:22-24 会取消进行中的部署，实施时需调整。队列不能替代部署前的版本和来源校验。
- [GitHub 默认变量](https://docs.github.com/en/actions/reference/workflows-and-actions/variables)中 GITHUB_RUN_NUMBER 按工作流递增，重跑保持该值并递增 GITHUB_RUN_ATTEMPT。用现有项目 semver 与 scripts/check-release.mjs 在 Windows、Volta Node 22.23.2 验证了 `0.4.3-beta.2 < 0.4.3-beta.2.ci.41.1 < 0.4.3-beta.2.ci.41.2 < 0.4.3-beta.2.ci.42.1 < 0.4.3-beta.3 < 0.4.3-beta.10 < 0.4.3 < 0.4.4-beta.0.ci.43.1`，格式与预发布标志检查通过。此结果只证明仓库检查和排序通过，尚未验证 iOS 打包、客户端解析或手机升级。

## 协议与资料

- [AltStore 软件源格式](https://faq.altstore.io/developers/make-a-source) 与 [升级规则](https://faq.altstore.io/developers/updating-apps) 规定应用标识、版本顺序、隐私权限及 entitlements 的匹配。注意区分 Classic 与公证分发。
- [SideStore 软件源说明](https://docs.sidestore.io/docs/advanced/app-sources) 说明兼容 AltSource 和 sidestore://source?url= 入口，提醒误带公证专属字段会导致导入失败。[Provenance 安装页](https://provenance-emu.com/install/) 可见两种 source?url= 入口；仅作交互参考，仍需在两个客户端实测。
- [SideStore 首次安装](https://docs.sidestore.io/docs/installation/install)、[SideStore FAQ](https://docs.sidestore.io/docs/faq)、[AltServer 条件](https://faq.altstore.io/altstore-classic/altserver)、[Apple 免费开发账号限制](https://developer.apple.com/help/account/basics/about-your-developer-account/)。发布教程前重新核对工具支持版本及配对步骤。
- [GitHub Actions 触发限制](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) 提示 GITHUB_TOKEN 触发的事件可能不启动后续流水线。[发布事件](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#release) 应结合人工重建和定时校对使用。
