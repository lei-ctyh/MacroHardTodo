# iOS 侧载说明

[文档中心](README.zh-CN.md) · [English](ios-sideload.md)

MacroHard Todo 需要 **iOS 16.4 或更高版本**。项目提供未签名的 IPA，需自行签名安装。

- **订阅更新**　在 [iOS 安装页](https://lei-ctyh.github.io/MacroHardTodo/#ios-install) 用 SideStore 或 AltStore Classic 添加软件源。
- **手动安装**　从 [GitHub Releases](https://github.com/lei-ctyh/MacroHardTodo/releases) 下载所需版本的 `*_ios_unsigned.ipa`，用 Sideloadly 等工具签名。

| 渠道 | 软件源地址 |
| --- | --- |
| 正式版（推荐） | `https://lei-ctyh.github.io/MacroHardTodo/ios/source.json` |
| [公开 Beta](https://lei-ctyh.github.io/MacroHardTodo/?channel=beta#ios-install) | `https://lei-ctyh.github.io/MacroHardTodo/ios/beta.json` |

正式版与 Beta 共用应用标识，每台设备建议只订阅一个源。切换渠道前请先导出备份。签名过期时请勿先卸载应用，尽量用原工具和账号续签。

工具使用与续签请参考 [SideStore](https://docs.sidestore.io/docs/installation/install)、[AltStore Classic](https://faq.altstore.io/altstore-classic/altserver) 或 [Sideloadly](https://sideloadly.io/) 的官方说明。

## 后台同步

[WebDAV 同步](webdav.zh-CN.md)请使用 HTTPS 地址。iOS 决定后台同步时间。手动划掉应用后，需重新打开才能恢复后台同步。
