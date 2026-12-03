(() => {
  const I18N = {
    en: {
      "nav.features": "Features",
      "nav.migration": "Migration",
      "nav.themes": "Wallpapers",
      "nav.ai": "AI & MCP",
      "nav.download": "Download",
      "nav.github": "GitHub",
      "hero.badge": "Now with MCP & mobile background sync →",
      "hero.title": "Built for focus. Stored locally.",
      "hero.subtitle":
        "Keep tasks on your own device, sync across desktop and phone over WebDAV, and connect AI agents — with direct import for existing Microsoft To Do lists.",
      "hero.downloadCta": "Download Free",
      "hero.githubCta": "Star on GitHub",
      "stage.myday": "My Day",
      "live.badge": "Live App · Try Clicking Around",
      "live.reset": "Reset",
      "live.fullscreen": "Full screen ↗",
      "pillars.title": "Your data stays local. Sync is up to you.",
      "pillars.subtitle": "No account required. Works offline out of the box.",
      "pillar1.title": "Local-first storage",
      "pillar1.desc": "Tasks, attachments, and wallpapers live on your device, with 21 days of automatic daily backups on desktop.",
      "pillar2.title": "Bring your own WebDAV",
      "pillar2.desc": "Sync with Jianguoyun, Nextcloud, Synology NAS, or any WebDAV server you already run.",
      "pillar3.title": "Consistent across platforms",
      "pillar3.desc": "Tauri v2 on desktop and Expo on mobile, sharing one experience across five operating systems.",
      "mig.title": "Bring your old lists over without starting from scratch.",
      "mig.subtitle":
        "Coming from Microsoft To Do? Sign in with a device code, pick the lists you want, and import them straight to your device.",
      "mig.point1": "Keeps lists, steps, due dates, reminders, repeat rules, and notes",
      "mig.point2": "Preview and select lists before importing, with automatic deduplication",
      "mig.point3": "Connects directly from your machine to Microsoft Graph — no third-party server",
      "themes.title": "14 original wallpapers, styled per list.",
      "themes.subtitle":
        "Choose from 14 vector wallpapers and 14 color themes — or use any local photo of your own.",
      "wp.alpine": "Alpine",
      "wp.aurora": "Aurora",
      "wp.sakura": "Sakura",
      "wp.dawn": "Dawn",
      "wp.lake": "Lake",
      "wp.nebula": "Nebula",
      "wp.forest": "Forest",
      "wp.canyon": "Canyon",
      "wp.sample1": "Plan weekly priorities",
      "wp.sample2": "Connect Claude Code via MCP",
      "ai.title": "Let Claude Code & Cursor manage your tasks.",
      "ai.subtitle":
        "Point <code>npx -y macrohard-todo-mcp</code> at your WebDAV folder — changes sync automatically to desktop and phone.",
      "ai.point1": "Supports stdio and HTTP MCP modes, plus a standalone <code>todo</code> CLI",
      "ai.point2": "Deleting tasks or creating lists/groups asks for confirmation first",
      "ai.point3": "Copy a redacted config snippet straight from Settings",
      "ai.docsLink": "Read AI Bridge Docs →",
      "ai.copy": "Copy",
      "ai.copied": "Copied",
      "mobile.title": "What you note on desktop is right in your pocket.",
      "mobile.subtitle": "Swipe actions, wheel pickers for reminders and repeat rules, background sync, and dark mode on Android and iOS.",
      "mobile.cap1": "My Day · Portrait wallpapers",
      "mobile.cap2": "Steps, reminders & notes",
      "mobile.cap3": "Planned (Dark mode)",
      "dl.title": "Free on every platform.",
      "dl.subtitle": "MIT licensed. Built from public source on GitHub Actions with SHA256 checksums.",
      "dl.win": "NSIS installer & portable ZIP",
      "dl.macArm": "Apple Silicon native .dmg",
      "dl.macIntel": "Intel x64 .dmg",
      "dl.linux": "Universal AppImage & .deb",
      "dl.android": "Standalone APK",
      "dl.ios": "Unsigned IPA (AltStore / Sideloadly)",
      "dl.get": "Download →",
      "dl.note":
        "No paid code-signing certs yet — allow via Windows SmartScreen or macOS Privacy & Security on first launch. Verify anytime with <code>SHA256SUMS.txt</code>.",
      "footer.mit": "MIT License · Independent open-source project",
      "footer.releases": "Releases",
      "footer.changelog": "Changelog",
      "footer.aiDocs": "MCP Docs",
      "os.windows": "Download for Windows",
      "os.macos": "Download for macOS",
      "os.linux": "Download for Linux",
      "os.android": "Download for Android",
      "os.ios": "Download for iOS",
    },
    zh: {
      "nav.features": "核心特性",
      "nav.migration": "一键迁移",
      "nav.themes": "原创壁纸",
      "nav.ai": "AI 接入",
      "nav.download": "立即下载",
      "nav.github": "GitHub",
      "hero.badge": "现已支持 MCP 与手机后台同步 →",
      "hero.title": "为专注打造的本地待办。",
      "hero.subtitle":
        "数据留在本地，通过 WebDAV 同步到电脑与手机，也能接上 AI 助手帮你管任务；支持直接导入 Microsoft To Do 的旧清单。",
      "hero.downloadCta": "免费下载",
      "hero.githubCta": "GitHub 点亮 Star",
      "stage.myday": "我的一天",
      "live.badge": "真实界面 · 可直接点击体验",
      "live.reset": "重置",
      "live.fullscreen": "全屏 ↗",
      "pillars.title": "数据留在本地，同步由你决定。",
      "pillars.subtitle": "不强制注册账号，断网打开就能用。",
      "pillar1.title": "本地优先存储",
      "pillar1.desc": "任务、附件与壁纸全部保存在本地，桌面端每天自动备份，保留 21 天快照。",
      "pillar2.title": "自带 WebDAV 同步",
      "pillar2.desc": "接入坚果云、Nextcloud、群晖 NAS 或任意 WebDAV，电脑和手机自动合并同步。",
      "pillar3.title": "全平台一致体验",
      "pillar3.desc": "桌面端基于 Tauri v2，移动端基于 Expo，一套体验覆盖五大主流系统。",
      "mig.title": "旧清单直接迁过来，不用从头开始。",
      "mig.subtitle":
        "如果你之前在用 Microsoft To Do，扫码或输入设备码登录，勾选列表即可完整迁入本地。",
      "mig.point1": "列表、子步骤、截止时间、提醒、重复规则与备注完整保留",
      "mig.point2": "导入前支持预览和勾选，重复执行自动去重",
      "mig.point3": "本机直连微软接口，数据不经过任何第三方服务器",
      "themes.title": "14 套原创壁纸，每个清单单独换肤。",
      "themes.subtitle": "内置 14 套矢量插画壁纸与 14 套主题色，也可以直接换成自己的本地图片。",
      "wp.alpine": "雪山",
      "wp.aurora": "极光",
      "wp.sakura": "樱暮",
      "wp.dawn": "破晓",
      "wp.lake": "湖光",
      "wp.nebula": "星云",
      "wp.forest": "森林",
      "wp.canyon": "峡谷",
      "wp.sample1": "整理本周工作计划",
      "wp.sample2": "给 Claude Code 接上待办 MCP",
      "ai.title": "让 Claude Code 和 Cursor 帮你管待办。",
      "ai.subtitle":
        "一行 <code>npx -y macrohard-todo-mcp</code> 接上你的 WebDAV，AI 改完后电脑与手机自动同步。",
      "ai.point1": "支持 stdio 与 HTTP 两种 MCP 模式，并附带独立的 <code>todo</code> 命令行",
      "ai.point2": "删任务、新建列表或分组均需确认，避免 AI 误操作",
      "ai.point3": "设置里直接生成脱敏配置，复制贴上就能用",
      "ai.docsLink": "查看 AI 接入文档 →",
      "ai.copy": "复制",
      "ai.copied": "已复制",
      "mobile.title": "电脑上记的，手机里也在。",
      "mobile.subtitle": "支持左滑操作、滚轮选提醒与重复周期、后台同步与深色模式，覆盖 Android 和 iOS。",
      "mobile.cap1": "我的一天 · 竖屏壁纸",
      "mobile.cap2": "子步骤、提醒与备注",
      "mobile.cap3": "计划内（深色模式）",
      "dl.title": "全平台免费下载。",
      "dl.subtitle": "MIT 开源，安装包全部由 GitHub Actions 从公开源码构建，附带 SHA256 校验。",
      "dl.win": "NSIS 安装包与绿色压缩包",
      "dl.macArm": "Apple Silicon 原生 .dmg",
      "dl.macIntel": "Intel 机型 x64 .dmg",
      "dl.linux": "通用 AppImage 与 .deb",
      "dl.android": "独立 APK 直接安装",
      "dl.ios": "未签名 IPA（AltStore / Sideloadly）",
      "dl.get": "下载 →",
      "dl.note":
        "个人开源项目暂未购买商业签名，首次打开在 Windows SmartScreen 或 macOS 隐私设置里放行即可，可用 <code>SHA256SUMS.txt</code> 核对。",
      "footer.mit": "MIT 开源 · 独立开源项目",
      "footer.releases": "历史版本",
      "footer.changelog": "更新日志",
      "footer.aiDocs": "MCP 文档",
      "os.windows": "下载 Windows 版",
      "os.macos": "下载 macOS 版",
      "os.linux": "下载 Linux 版",
      "os.android": "下载 Android 版",
      "os.ios": "下载 iOS 版",
    },
  };

  const CODE_SNIPPETS = {
    mcp: `{
  "mcpServers": {
    "macrohard-todo": {
      "command": "npx",
      "args": ["-y", "macrohard-todo-mcp"],
      "env": {
        "TODO_WEBDAV_URL": "https://dav.jianguoyun.com/dav/Todo",
        "TODO_WEBDAV_USER": "you@example.com",
        "TODO_WEBDAV_PASSWORD": "<YOUR_WEBDAV_APP_PASSWORD>",
        "TODO_AGENT_ID": "agent:claude-code"
      }
    }
  }
}`,
    cli: `# Install globally (registers \`todo\` and \`todo-mcp\`)
npm install -g macrohard-todo-mcp

export TODO_WEBDAV_URL='https://dav.jianguoyun.com/dav/Todo'
export TODO_WEBDAV_USER='you@example.com'
export TODO_WEBDAV_PASSWORD='<YOUR_WEBDAV_APP_PASSWORD>'

todo tasks --myday --json
todo add "Review Q4 roadmap" --due tomorrow --importance high --myday
todo add "Call Mom" --remind-in 30m`,
  };

  let currentLang = (() => {
    try {
      const saved = localStorage.getItem("mht-site-lang");
      if (saved === "en" || saved === "zh") return saved;
    } catch {}
    return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
  })();

  let currentStage = "myday";
  let currentCodeTab = "mcp";
  let currentWp = "alpine";

  function detectOS() {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes("android")) return "android";
    if (/iphone|ipad|ipod/.test(ua)) return "ios";
    if (ua.includes("mac os") || ua.includes("macintosh")) return "macos";
    if (ua.includes("win")) return "windows";
    if (ua.includes("linux")) return "linux";
    return null;
  }

  let liveLoadedLang = null;

  function demoUrl(reset = false) {
    const langParam = currentLang === "zh" ? "zh" : "en";
    return `./demo/?lang=${langParam}${reset ? "&reset=1" : ""}`;
  }

  function updateLiveDemo(forceReset = false) {
    const iframe = document.getElementById("live-demo-frame");
    const fsLink = document.getElementById("live-fullscreen-link");
    if (fsLink) fsLink.setAttribute("href", demoUrl(false));
    if (!iframe) return;
    if (forceReset || liveLoadedLang !== currentLang) {
      iframe.src = demoUrl(forceReset);
      liveLoadedLang = currentLang;
    }
  }

  function applyLanguage(lang) {
    currentLang = lang;
    try {
      localStorage.setItem("mht-site-lang", lang);
    } catch {}
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    const dict = I18N[lang];

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!key || !(key in dict)) return;
      if (dict[key].includes("<code>")) el.innerHTML = dict[key];
      else el.textContent = dict[key];
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === lang);
    });

    const os = detectOS();
    const dlLabel = document.getElementById("primary-download-label");
    if (dlLabel && os && dict[`os.${os}`]) {
      dlLabel.textContent = dict[`os.${os}`];
    }

    const isZh = lang === "zh";
    const migrationImg = document.getElementById("migration-img");
    if (migrationImg) {
      migrationImg.src = isZh
        ? "./screenshots/desktop-migration-zh.gif"
        : "./screenshots/desktop-migration-en.gif";
    }
    const themesImg = document.getElementById("themes-img");
    if (themesImg) {
      themesImg.src = isZh
        ? "./screenshots/desktop-themes-zh.png"
        : "./screenshots/desktop-themes-en.png";
    }
    const mob1 = document.getElementById("mob-img-1");
    const mob2 = document.getElementById("mob-img-2");
    const mob3 = document.getElementById("mob-img-3");
    if (mob1) mob1.src = isZh ? "./screenshots/mobile-myday.png" : "./screenshots/mobile-myday-en.png";
    if (mob2) mob2.src = isZh ? "./screenshots/mobile-detail.png" : "./screenshots/mobile-detail-en.png";
    if (mob3) mob3.src = isZh ? "./screenshots/mobile-planned-dark.png" : "./screenshots/mobile-planned-dark-en.png";

    const wpLabel = document.getElementById("wp-live-name");
    if (wpLabel && dict[`wp.${currentWp}`]) {
      wpLabel.textContent = dict[`wp.${currentWp}`];
    }

    updateLiveDemo(false);
  }

  // Language switcher
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang");
      if (lang === "en" || lang === "zh") applyLanguage(lang);
    });
  });

  const resetLiveBtn = document.getElementById("live-reset-btn");
  if (resetLiveBtn) {
    resetLiveBtn.addEventListener("click", () => {
      updateLiveDemo(true);
    });
  }

  // Wallpaper interactive switcher
  document.querySelectorAll(".wp-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      currentWp = chip.getAttribute("data-wp") || "alpine";
      const tone = chip.getAttribute("data-tone") || "light";
      document.querySelectorAll(".wp-chip").forEach((c) => c.classList.toggle("active", c === chip));
      const card = document.getElementById("wp-live-card");
      const nameEl = document.getElementById("wp-live-name");
      if (card) {
        card.style.backgroundImage = `url('./assets/backgrounds/${currentWp}.svg')`;
        card.classList.toggle("tone-dark", tone === "dark");
        card.classList.toggle("tone-light", tone !== "dark");
      }
      if (nameEl) {
        nameEl.textContent = I18N[currentLang][`wp.${currentWp}`] || currentWp;
      }
    });
  });

  // Code tabs & Copy
  const codeBlock = document.querySelector("#ai-code-block code");
  document.querySelectorAll(".code-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentCodeTab = tab.getAttribute("data-code-tab") || "mcp";
      document.querySelectorAll(".code-tab").forEach((t) => t.classList.toggle("active", t === tab));
      if (codeBlock) codeBlock.textContent = CODE_SNIPPETS[currentCodeTab];
    });
  });

  const copyBtn = document.getElementById("copy-code-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CODE_SNIPPETS[currentCodeTab]);
        copyBtn.textContent = I18N[currentLang]["ai.copied"];
        setTimeout(() => {
          copyBtn.textContent = I18N[currentLang]["ai.copy"];
        }, 1800);
      } catch {}
    });
  }

  // Hydrate latest GitHub Release links dynamically
  fetch("https://api.github.com/repos/lei-ctyh/MacroHardTodo/releases/latest")
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !Array.isArray(rel.assets)) return;
      const badge = document.getElementById("release-badge");
      if (badge && rel.tag_name) badge.textContent = rel.tag_name;

      const findAsset = (re) => rel.assets.find((a) => re.test(a.name))?.browser_download_url;
      const map = {
        windows: findAsset(/_x64-setup\.exe$/i),
        "macos-arm": findAsset(/_aarch64\.dmg$/i),
        "macos-x64": findAsset(/_x64\.dmg$/i),
        linux: findAsset(/\.AppImage$/i),
        android: findAsset(/_android\.apk$/i),
        ios: findAsset(/_ios_unsigned\.ipa$/i),
      };

      document.querySelectorAll(".dl-card[data-platform]").forEach((card) => {
        const key = card.getAttribute("data-platform");
        if (key && map[key]) card.setAttribute("href", map[key]);
      });

      const os = detectOS();
      const primary = document.getElementById("primary-download");
      if (primary && os) {
        const direct =
          os === "windows"
            ? map.windows
            : os === "macos"
              ? map["macos-arm"]
              : os === "linux"
                ? map.linux
                : os === "android"
                  ? map.android
                  : os === "ios"
                    ? map.ios
                    : null;
        if (direct) primary.setAttribute("href", direct);
      }
    })
    .catch(() => {});

  applyLanguage(currentLang);
})();
