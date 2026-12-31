<div align="center">
  <img src="packages/assets/logo.png" alt="MacroHard Todo" width="84" height="84" />
  <h1>MacroHard Todo</h1>
  <p><strong>微软 To Do 用户的下一站</strong></p>
  <p>延续习惯 · 自主可控 · 更进一步 · 恰到好处</p>
  <p>一款免费开源的跨平台待办应用。带上原有的清单，照常安排每一天，数据保存在自己的设备上。</p>
  <p><a href="README.md">English</a> · <strong>简体中文</strong></p>
  <p>
    <a href="https://lei-ctyh.github.io/MacroHardTodo/">官网</a> ·
    <a href="https://lei-ctyh.github.io/MacroHardTodo/demo/?lang=zh">在线体验</a> ·
    <a href="https://github.com/lei-ctyh/MacroHardTodo/releases/latest">下载安装包</a> ·
    <a href="docs/README.zh-CN.md">使用文档</a>
  </p>
  <p>
    <a href="https://github.com/lei-ctyh/MacroHardTodo/releases"><img src="https://img.shields.io/github/v/release/lei-ctyh/MacroHardTodo?style=flat-square&color=2564cf" alt="Release" /></a>
    <a href="https://www.npmjs.com/package/macrohard-todo-mcp"><img src="https://img.shields.io/npm/v/macrohard-todo-mcp?style=flat-square&label=npm%20MCP&color=7c3aed" alt="npm macrohard-todo-mcp" /></a>
    <a href="https://github.com/lei-ctyh/MacroHardTodo/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/lei-ctyh/MacroHardTodo/ci.yml?branch=master&style=flat-square&label=CI" alt="CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square" alt="Expo SDK 58" />
    <a href="https://linux.do/"><img src="https://img.shields.io/badge/Community-LINUX_DO-1c1c1e?style=flat-square" alt="LINUX DO" /></a>
  </p>
</div>

![MacroHard Todo 桌面端演示](docs/screenshots/desktop-demo-zh.gif)

**目录** · [开发初衷](#开发初衷) · [产品理念](#产品理念) · [主要功能](#主要功能) · [界面截图](#界面截图) · [下载安装](#下载安装) · [快速上手](#快速上手) · [从微软 To Do 迁移](#从微软-to-do-迁移) · [使用文档](#使用文档) · [本地开发](#本地开发) · [反馈与交流](#反馈与交流) · [开源协议](#开源协议)

## 开发初衷

我用了很多年 Microsoft To Do。早上打开「我的一天」，从各个清单里挑几件今天想做的事。忙完一件，打个勾。这些年也试过不少别的待办软件，用着用着，还是会换回来。

后来看到[微软宣布将逐步停用 To Do 应用](https://support.microsoft.com/en-us/planner/to-do-to-planner)，我才意识到，除了清单里攒下来的待办，我还想把这套用了多年的习惯一起带走。

于是我动手做了 MacroHard Todo。既然自己做，就顺手补上一直想要的周历和桌面小组件。至于那些只想打开清单、记一件事的日子，我希望它还和以前一样简单。

## 产品理念

| 产品理念 | 在应用中如何体现 |
| --- | --- |
| **延续习惯** | 「我的一天」「计划内」、清单分组和右侧详情，都在熟悉的位置。 |
| **自主可控** | 打开就能在本机使用。需要同步时，由你选择存放数据的 WebDAV 服务。 |
| **更进一步** | 把待办拖进周历，给它留出时间。也可以在桌面小组件里直接勾掉完成的事。 |
| **恰到好处** | 日历、日程和专注时段可以分别开关。只想用清单时，就让界面只留下需要的部分。 |

## 主要功能

支持 Windows、macOS、Linux、Android 和 iOS。已有微软 To Do 清单？可以先看[桌面端迁移演示](#从微软-to-do-迁移)。

- **日常规划**：支持「我的一天」「明天」与未完成顺延；侧栏文件夹和清单可自由混排；支持 Markdown 备注和中文拼音搜索。
- **日历与周历排期**：清单旁可展开周历，将待办直接拖进时间段；同时管理日程与待办，内置农历、中国法定节假日和调休工作日重复。
- **电脑与安卓小组件**：桌面端支持清单与日/周/月历小组件（可置顶或贴桌面，松手自动贴边）；安卓提供 4 套原生小组件，主屏直接打勾或快速添加。
- **本地存储与 WebDAV 同步**：数据存在本机并自动保留 21 天每日备份；多设备同步支持坚果云、Nextcloud、群晖 NAS 等 WebDAV 服务。
- **AI 助手**：开启 WebDAV 后，可让 Claude、Cursor 或 Codex 查询和批量更新待办。删除任务或新建清单前会先请求确认。

## 界面截图

### 日历与周历排期

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/calendar-week-zh.png" alt="我的一天与周历排期" />
      <br /><sub>将「我的一天」里的任务直接拖进右边周历排时间</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/calendar-zh.png" alt="日历月视图" />
      <br /><sub>月视图，带清单配色、农历和法定休/班标记</sub>
    </td>
  </tr>
</table>

### 电脑桌面小组件

<table>
  <tr>
    <td align="center" width="40%">
      <img src="docs/screenshots/widget-zh.png" alt="桌面清单小组件" height="300" />
      <br /><sub>清单小组件</sub>
    </td>
    <td align="center" width="60%">
      <img src="docs/screenshots/widget-month-zh.png" alt="桌面月历小组件" height="300" />
      <br /><sub>月历小组件，选中日期在右侧显示当天安排</sub>
    </td>
  </tr>
</table>

<details>
<summary>更多电脑端截图、AI 接入和迁移演示</summary>

**我的一天与任务详情（浅色）**

![桌面端我的一天与任务详情](docs/screenshots/desktop-myday-light.png)

**14 套内置壁纸与 14 套纯色主题**

![桌面端主题与壁纸](docs/screenshots/desktop-themes-zh.png)

> 可前往官网 [**壁纸预览页**](https://lei-ctyh.github.io/MacroHardTodo/#wallpapers) 切换查看全部 14 套壁纸在电脑和手机上的效果。

**计划内视图（深色）**

![桌面端计划内深色模式](docs/screenshots/desktop-planned-dark.png)

**软件内 AI 接入引导（MCP & CLI）**

![桌面端 AI 接入弹窗](docs/screenshots/desktop-agent-bridge.png)

</details>

<details>
<summary>手机端截图与演示</summary>

<p align="center">
  <img src="docs/screenshots/mobile-demo-zh.gif" alt="移动端演示" width="198" />
  <img src="docs/screenshots/mobile-myday.png" alt="移动端我的一天" width="198" />
  <img src="docs/screenshots/mobile-detail.png" alt="移动端任务详情" width="198" />
  <img src="docs/screenshots/mobile-planned-dark.png" alt="移动端计划内深色" width="198" />
</p>

</details>

<details>
<summary>壁纸在电脑和手机上的效果对比</summary>

| 主题 | 电脑端（横屏 SVG） | 手机端（竖屏 WebP） |
| :---: | :---: | :---: |
| **雪山** | <img src="docs/screenshots/wallpapers/alpine-zh-pc.webp" alt="雪山壁纸桌面端" width="480" /> | <img src="docs/screenshots/wallpapers/alpine-zh-mobile.webp" alt="雪山壁纸移动端" width="140" /> |
| **极光** | <img src="docs/screenshots/wallpapers/aurora-zh-pc.webp" alt="极光壁纸桌面端" width="480" /> | <img src="docs/screenshots/wallpapers/aurora-zh-mobile.webp" alt="极光壁纸移动端" width="140" /> |
| **樱暮** | <img src="docs/screenshots/wallpapers/sakura-zh-pc.webp" alt="樱暮壁纸桌面端" width="480" /> | <img src="docs/screenshots/wallpapers/sakura-zh-mobile.webp" alt="樱暮壁纸移动端" width="140" /> |
| **峡谷** | <img src="docs/screenshots/wallpapers/canyon-zh-pc.webp" alt="峡谷壁纸桌面端" width="480" /> | <img src="docs/screenshots/wallpapers/canyon-zh-mobile.webp" alt="峡谷壁纸移动端" width="140" /> |

</details>

## 下载安装

前往 [最新正式版](https://github.com/lei-ctyh/MacroHardTodo/releases/latest) 下载对应系统的安装包，更新记录见 [CHANGELOG.md](CHANGELOG.md)。

| 平台 | 推荐下载 | 备选 / 说明 |
| --- | --- | --- |
| **Windows (x64)** | `*_x64-setup.exe`（NSIS 安装向导） | `*_windows_x64_portable.zip`（绿色免安装） |
| **macOS (Apple Silicon)** | `*_aarch64.dmg` | — |
| **macOS (Intel)** | `*_x64.dmg` | — |
| **Linux (x64)** | `*.AppImage`（支持 `.zsync` 增量更新） | `*.deb`（Debian / Ubuntu） |
| **Android** | `*_android-arm64-v8a.apk`（绝大多数安卓机） | 另提供 `armeabi-v7a` / `x86` / `x86_64` 分架构包 |
| **iOS（16.4+）** | [iPhone / iPad 安装入口](https://lei-ctyh.github.io/MacroHardTodo/#ios-install) · `*_ios_unsigned.ipa` | 用 SideStore 或 AltStore Classic 订阅，也可用 Sideloadly 签名。可选[公开 Beta](https://lei-ctyh.github.io/MacroHardTodo/?channel=beta#ios-install)。 |

Windows 和 macOS 首次打开未签名安装包时可能会提示拦截，可将文件 SHA-256 与发布页的 `SHA256SUMS.txt` 对照（软件内更新会自动校验）。

软件源地址和换源注意事项见 [iOS 侧载说明](docs/ios-sideload.zh-CN.md)。

## 快速上手

打开「我的一天」，输入第一件待办。点开任务就能添加步骤、提醒、标签和 Markdown 备注。只在本机使用的话，到这里就可以了。

### 从微软 To Do 迁移

1. 在桌面端打开 **设置 → 同步与数据 → 从微软 To Do 迁移**。展开侧栏时，点击左上角头像旁的账户区域即可找到设置。
2. 点击 **登录微软账号**，按提示在浏览器中完成只读授权。向导已内置应用 ID，通常无需自行注册。
3. 预览清单和任务数量，勾选想带过来的清单，确认导入后核对结果。

![从微软 To Do 迁移演示](docs/screenshots/desktop-migration-zh.gif)

导入会保留完成状态、子步骤、重要标记和支持的重复规则。「我的一天」历史安排、已标记邮件、清单分组和附件不在导入范围内。详见[迁移指南](docs/migration.zh-CN.md)。

### 在手机和电脑之间同步

在各设备的设置中启用 [WebDAV 同步](docs/webdav.zh-CN.md)，指向同一服务和目录。桌面端导入的清单也能同步到手机。

<details>
<summary>可选：接入 AI 助手（MCP 配置）</summary>

开启 WebDAV 后，在 **设置 → 同步与数据 → AI Agent 接入** 复制配置，或替换下方示例中的地址和凭据后加入 MCP 客户端。

```json
{
  "mcpServers": {
    "macrohard-todo": {
      "command": "npx",
      "args": ["-y", "macrohard-todo-mcp"],
      "env": {
        "TODO_WEBDAV_URL": "https://your-webdav.example/dav/macrohard-todo",
        "TODO_WEBDAV_USER": "your-username",
        "TODO_WEBDAV_PASS": "your-app-password"
      }
    }
  }
}
```

</details>

## 使用文档

浏览[文档目录](docs/README.zh-CN.md)，或直接查看：

| 主题 | 文档 |
| --- | --- |
| 桌面端快捷键 | [快捷键速查](docs/shortcuts.zh-CN.md) |
| 本地数据与备份 | [数据存储位置](docs/storage.zh-CN.md) |
| 导入与多端同步 | [从微软 To Do 迁移](docs/migration.zh-CN.md) · [WebDAV 同步](docs/webdav.zh-CN.md) |
| 接入 AI 客户端 | [快速接入](docs/ai-setup.zh-CN.md) · [MCP 与 CLI 说明](docs/mcp-setup.zh-CN.md) |

## 本地开发

桌面端使用 Tauri v2 + React + Rust，移动端使用 Expo / React Native，AI 桥接使用 Node.js，三端共享 `packages/core`。

环境要求、启动、构建和测试步骤见[开发指南](docs/development.zh-CN.md)。提交修复请附上回归测试。

## 反馈与交流

- [GitHub Issues](https://github.com/lei-ctyh/MacroHardTodo/issues) — 反馈 Bug 时请附上版本号、系统和复现步骤。
- 如有「设置 → 关于 → 导出诊断日志」，请在问题出现后尽快导出，注明发生时间和时区。GitHub Issue 公开可见，请先检查内容，只附相关片段，切勿上传任务备份或凭证。
- [**LINUX DO**](https://linux.do/) — 真诚、友善、团结、专业，共建你我引以为荣之社区。

## 开源协议

MacroHard Todo 是独立开源项目，与 Microsoft 无关联。

- 代码：[MIT License](LICENSE)
- 图标：[Lucide](https://lucide.dev/)（ISC License）
- Logo 与 14 套内置壁纸均为本项目原创矢量图
