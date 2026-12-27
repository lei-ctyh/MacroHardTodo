# iOS Sideload Installation Guide

[Documentation](README.md) · **English** · [简体中文](ios-sideload.zh-CN.md) · [AI Quickstart →](ai-setup.md) · [MCP Setup →](mcp-setup.md)

MacroHard Todo is an independent open-source project without a paid Apple Developer Program subscription, so the iOS release is distributed as an **unsigned `.ipa`** file built transparently from public source via GitHub Actions.

You can install it on your iPhone using any **free Apple ID** on Windows or macOS — no jailbreak and no paid developer account required.

> [!IMPORTANT]
> **System requirement: iOS 16.4 or later.** Due to Expo SDK 58's minimum native deployment target, devices running iOS 16.3.1 or earlier will crash immediately on launch even if a sideloading tool bypasses the version check during installation.

<p align="center">
  <img src="screenshots/mobile-myday-en.png" alt="Mobile My Day" width="210" />
  <img src="screenshots/mobile-detail-en.png" alt="Mobile Task Detail" width="210" />
  <img src="screenshots/mobile-planned-dark-en.png" alt="Mobile Planned Dark Mode" width="210" />
</p>

## Subscribe on your phone

Open the [stable installation page](https://lei-ctyh.github.io/MacroHardTodo/#ios-install) or scan the QR code on the desktop site. Tap your installed tool, confirm the source and permissions, then find and install MacroHard Todo. If a browser blocks the link, use Safari or tap + in Sources and paste one URL below. Before the first deployment or during an outage, use the manual IPA instructions below.

| Channel | Source URL |
| --- | --- |
| Stable (default) | `https://lei-ctyh.github.io/MacroHardTodo/ios/source.json` |
| [Public Beta](https://lei-ctyh.github.io/MacroHardTodo/?channel=beta#ios-install) | `https://lei-ctyh.github.io/MacroHardTodo/ios/beta.json` |

Beta includes development builds published by the maintainer. Anyone with a link can download them. Both channels use the same app identifier. Back up your data and choose one source per device. Switching the website view leaves your subscriptions unchanged. To leave Beta, wait for the corresponding stable release or a later one. Switch sources in the client while keeping the app, signing account and tool. Stop and check your backup if asked to uninstall, downgrade or change identifiers.

<a id="sidestore"></a>
### SideStore

Check the [SideStore installation guide](https://docs.sidestore.io/docs/installation/install) for supported OS versions. Use a computer for initial installation and pairing. Keep the pairing file private on your own devices. Trust the developer, enable Developer Mode when prompted, join Wi-Fi and connect LocalDevVPN as instructed before opening SideStore. Check the local VPN if refresh fails. An OS upgrade may require pairing again.

<a id="altstore-classic"></a>
### AltStore Classic

Follow the [AltServer guide](https://faq.altstore.io/altstore-classic/altserver) on your computer. Connect over USB, trust the computer, install AltStore Classic and follow the prompts to trust the developer and enable Developer Mode. For installation and renewal, keep AltServer running and use the same network with Wi-Fi sync enabled or connect via USB. Our website never asks for Apple credentials, verification codes or pairing files.

### Updates and signing

Refresh Sources, then check My Apps and select the available update. To renew the current signature, use Refresh in My Apps and check the new expiry date. Background refresh can fail, so check before expiry. If the signature expires, restore your tool first and try signing in place with the same account. Avoid deleting the app. In-place upgrades and data retention in both clients still need device verification.

## Manual IPA installation

---

## Step 1: Download the IPA & Prepare Tools

1. Download the latest `*_ios_unsigned.ipa` from [**GitHub Releases**](https://github.com/lei-ctyh/MacroHardTodo/releases) (you can optionally verify its checksum against `SHA256SUMS.txt`).
2. Install [**Sideloadly**](https://sideloadly.io/) on your computer (recommended for both Windows and macOS — AltStore / SideStore also work):
   - **Windows**: Install the **non-Microsoft Store** versions of **iTunes** and **iCloud** (Sideloadly's homepage provides direct Apple links), then install Sideloadly.
   - **macOS**: Download and drag Sideloadly into `Applications`.
3. Connect your iPhone to your computer with a USB cable and tap **Trust This Computer** on your iPhone.

---

## Step 2: Sign & Install with Sideloadly

1. Open **Sideloadly** — confirm your iPhone appears under **iDevice**.
2. Drag and drop `*_ios_unsigned.ipa` into the **IPA** icon area.
3. Enter your **Apple ID** (any free Apple account works; you can also use a spare Apple ID if you prefer).
4. Click **Start** and complete Apple ID password / 2FA verification if prompted.
5. Wait until the status shows **Done** — the **MacroHard Todo** icon will now appear on your iPhone home screen.

> [!TIP]
> **Using AltStore / SideStore instead?**
> You can also open `*_ios_unsigned.ipa` directly with AltStore or SideStore on your iPhone, which can automate 7-day refreshes over Wi-Fi without plugging in a USB cable.

---

## Step 3: Trust the Certificate on Your iPhone (First Time Only)

Before launching the app for the first time, iOS requires you to trust your own Apple ID's signing profile:

1. Open iPhone **Settings → General → VPN & Device Management**.
2. Under **Developer App**, tap your Apple ID email.
3. Tap **Trust "<your Apple ID>"** and confirm.
4. *(iOS 16+ only, if prompted)* Enable **Settings → Privacy & Security → Developer Mode**, restart your iPhone, and confirm.
5. Return to the home screen and open **MacroHard Todo**.

---

## Step 4: Turn On WebDAV Sync & Background Sync Tips

To keep tasks synced with Windows / macOS / Linux / Android:

1. Open **Settings → WebDAV Multi-Device Sync** in the mobile app.
2. Enter your **HTTPS** WebDAV URL (e.g. `https://dav.jianguoyun.com/dav/Todo`), username, and App Password.
   - **Important**: iOS release builds enforce Apple's App Transport Security (ATS), so your WebDAV URL must use **`https://`** (plain `http://` is blocked).
3. Tap **Test Connection** → **Save & Sync**.

### How iOS Background Sync Works

- Background sync registers automatically once WebDAV is configured.
- **Foreground sync**: Automatically checks for updates when you return to the app (>60 seconds since last sync), or pull/tap sync anytime.
- **Background sync**: Powered by iOS `BGTaskScheduler`, which runs **opportunistically** when iOS decides power/network conditions are suitable.
- **Don't force-swipe-kill the app**: Swiping MacroHard Todo out of the iOS app switcher disables system background execution until you open it again.

---

## 7-Day Renewal & Free Apple ID Limits

Because free Apple IDs sign apps with a personal 7-day certificate:

| Topic | What to Expect |
| --- | --- |
| **7-day expiration** | After 7 days, iOS won't open the app until you re-sign it. |
| **Will I lose my data?** | Back up first. Try signing in place with the same tool and Apple ID. Changing accounts, tools or app identifiers can leave local data inaccessible. |
| **3-app limit** | Apple limits free accounts to at most **3 active sideloaded apps** per device (and 10 App IDs per week). |
| **Sideloadly auto-refresh** | Turn on **Wi-Fi Sideloading** in Sideloadly to refresh automatically when your iPhone and PC share the same Wi-Fi. |

---

## Troubleshooting

- **App installs successfully but crashes immediately on launch**: Check **Settings → General → About** and confirm your device runs **iOS 16.4 or later** (iOS 16.3.1 and earlier are unsupported and crash on startup when force-installed).
- **"Untrusted Developer" popup**: Go to **Settings → General → VPN & Device Management** and tap **Trust**.
- **"Maximum number of apps for free development profiles reached"**: You already have 3 sideloaded apps signed by this Apple ID. Remove one unused sideloaded app (or use another Apple ID) and retry.
- **"App is no longer available" after a week** — Check the expiry date and follow the recovery steps above before considering removal.
- **WebDAV connection fails on iPhone**: Make sure the server URL starts with `https://` with a valid certificate, and that you are using a **WebDAV App Password** rather than your account login password.
