# iOS sideloading notes

[Documentation](README.md) · [简体中文](ios-sideload.zh-CN.md)

MacroHard Todo requires **iOS 16.4 or later**. The IPA is unsigned and requires signing before installation.

- **Subscribe to updates** from the [iOS install page](https://lei-ctyh.github.io/MacroHardTodo/#ios-install) using SideStore or AltStore Classic.
- **Install a specific version** by downloading `*_ios_unsigned.ipa` from [GitHub Releases](https://github.com/lei-ctyh/MacroHardTodo/releases) and signing it with a tool such as Sideloadly.

| Channel | Source URL |
| --- | --- |
| Stable (recommended) | `https://lei-ctyh.github.io/MacroHardTodo/ios/source.json` |
| [Public Beta](https://lei-ctyh.github.io/MacroHardTodo/?channel=beta#ios-install) | `https://lei-ctyh.github.io/MacroHardTodo/ios/beta.json` |

Stable and Beta share a bundle ID. Choose one source per device and export a backup before switching channels. If your signature expires, keep the app installed and try renewing with the original tool and account.

For setup and renewal, see the official instructions for [SideStore](https://docs.sidestore.io/docs/installation/install), [AltStore Classic](https://faq.altstore.io/altstore-classic/altserver), or [Sideloadly](https://sideloadly.io/).

## Background sync

Use HTTPS for [WebDAV sync](webdav.md). iOS schedules background sync. If you force quit the app, reopen it to resume background sync.
