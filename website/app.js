(() => {
  const I18N = {
    en: {
      "nav.features": "Features",
      "nav.migration": "Migration",
      "nav.themes": "Themes",
      "nav.ai": "AI & MCP",
      "nav.download": "Download",
      "nav.github": "GitHub",
      "hero.badge": "MIT Open Source · Local-First",
      "hero.title": "Your tasks, back in your hands.",
      "hero.subtitle":
        "An open-source Microsoft To Do alternative. One-click migration, local-first storage, WebDAV sync, and native MCP for AI.",
      "hero.downloadCta": "Download Free",
      "hero.tryLiveCta": "Try Live Demo",
      "hero.githubCta": "Star on GitHub",
      "hero.platforms": "Windows · macOS · Linux · Android · iOS · CLI & MCP",
      "stage.myday": "My Day",
      "stage.live": "Live Demo ✨",
      "stage.demo": "Walkthrough GIF",
      "stage.dark": "Planned (Dark)",
      "live.badge": "Interactive · Try Clicking Around",
      "live.reset": "Reset",
      "live.fullscreen": "Full screen ↗",
      "pillars.eyebrow": "Designed for clarity",
      "pillars.title": "Familiar workflow, zero cloud lock-in.",
      "pillars.subtitle": "One shared TypeScript core powering desktop, mobile, and AI.",
      "pillar1.title": "Local-First Forever",
      "pillar1.desc": "Stored locally with zero account required and 21-day automatic daily backups.",
      "pillar2.title": "Bring Your Own WebDAV",
      "pillar2.desc": "Sync across devices with Jianguoyun, Nextcloud, or Synology NAS.",
      "pillar3.title": "All Platforms, Truly Light",
      "pillar3.desc": "Tauri v2 desktop and Expo mobile across five operating systems.",
      "mig.eyebrow": "Effortless Switch",
      "mig.title": "Bring your Microsoft To Do data in one click.",
      "mig.subtitle":
        "Sign in via Microsoft Graph device code, pick your lists, and move everything straight to your device.",
      "mig.list1": "🚀 Product Roadmap",
      "mig.list2": "📋 Weekly Reviews",
      "mig.list3": "📚 Reading & Notes",
      "mig.count1": "12 tasks",
      "mig.count2": "8 tasks",
      "mig.count3": "15 tasks",
      "mig.tag1": "Subtasks",
      "mig.tag2": "Due dates",
      "mig.tag3": "Reminders",
      "mig.tag4": "Recurrence",
      "mig.tag5": "Importance",
      "mig.tag6": "Notes",
      "mig.point1": "Imports lists, subtasks, due dates, reminders, recurrence, and notes",
      "mig.point2": "Selective list preview with safe deduplication on repeat imports",
      "mig.point3": "Direct device-to-Microsoft transfer — no third-party servers",
      "themes.eyebrow": "Craft & Aesthetics",
      "themes.title": "14 original vector wallpapers for calm focus.",
      "themes.subtitle":
        "14 dual-source vector artworks + 14 gradient themes. Style every list individually.",
      "wp.alpine": "Alpine",
      "wp.aurora": "Aurora",
      "wp.sakura": "Sakura",
      "wp.dawn": "Dawn",
      "wp.lake": "Lake",
      "wp.nebula": "Nebula",
      "wp.forest": "Forest",
      "wp.canyon": "Canyon",
      "wp.sample1": "Ship MacroHard Todo v0.2.1",
      "wp.sample2": "Connect Claude Code via MCP",
      "ai.eyebrow": "AI-Native Workflow",
      "ai.title": "Let Claude Code & Cursor manage your tasks.",
      "ai.subtitle":
        "Zero-dependency <code>npx -y macrohard-todo-mcp</code> syncs cleanly over your WebDAV file.",
      "ai.point1": "Works via stdio & Streamable HTTP MCP, plus standalone <code>todo</code> CLI",
      "ai.point2": "Deletes and new lists/groups always require explicit confirmation",
      "ai.point3": "One-click redacted config generator built right into Settings",
      "ai.docsLink": "Read the AI Agent Bridge Guide →",
      "ai.copy": "Copy",
      "ai.copied": "Copied",
      "mobile.eyebrow": "Desktop + Mobile",
      "mobile.title": "Calm on your desk. Effortless in your pocket.",
      "mobile.subtitle": "Swipeable cards, native pickers, background WebDAV sync, and dark mode.",
      "mobile.cap1": "My Day & Portrait Wallpapers",
      "mobile.cap2": "Subtasks, Reminders & Notes",
      "mobile.cap3": "Planned View in Dark Mode",
      "dl.eyebrow": "Get MacroHard Todo",
      "dl.title": "Free & open source on every platform.",
      "dl.subtitle": "Built transparently by GitHub Actions with SHA256 checksums.",
      "dl.win": "NSIS installer & portable ZIP",
      "dl.macArm": "Apple Silicon native .dmg",
      "dl.macIntel": "Intel x64 .dmg",
      "dl.linux": "Universal AppImage & .deb",
      "dl.android": "Standalone release APK",
      "dl.ios": "Unsigned IPA (AltStore / Sideloadly)",
      "dl.get": "Download →",
      "dl.note":
        "Unsigned open-source binaries — allow via Windows SmartScreen or macOS Privacy & Security on first launch. Verify anytime with <code>SHA256SUMS.txt</code>.",
      "footer.mit": "MIT Licensed · Not affiliated with Microsoft",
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
      "hero.badge": "MIT 开源免费 · 本地优先",
      "hero.title": "把待办的主权，重新交还给你。",
      "hero.subtitle":
        "Microsoft To Do 开源平替。一键迁入原有清单，本地优先、WebDAV 同步、原生接入 AI。",
      "hero.downloadCta": "免费下载",
      "hero.tryLiveCta": "在线试玩",
      "hero.githubCta": "GitHub 点亮 Star",
      "hero.platforms": "Windows · macOS · Linux · Android · iOS · CLI & MCP",
      "stage.myday": "我的一天",
      "stage.live": "在线试玩 ✨",
      "stage.demo": "交互演示 GIF",
      "stage.dark": "计划内（深色）",
      "live.badge": "真实应用 · 可直接点击体验",
      "live.reset": "重置",
      "live.fullscreen": "全屏 ↗",
      "pillars.eyebrow": "克制而专注",
      "pillars.title": "熟悉的顺手体验，彻底告别云端锁定。",
      "pillars.subtitle": "一套纯 TypeScript 内核，同时驱动桌面端、移动端与 AI 工具链。",
      "pillar1.title": "本地优先，断网秒开",
      "pillar1.desc": "数据全存本地，无需账号，自动保留 21 天每日快照。",
      "pillar2.title": "自带 WebDAV 同步",
      "pillar2.desc": "支持坚果云、Nextcloud 与群晖 NAS，多端自动合并与后台同步。",
      "pillar3.title": "全平台原生轻量",
      "pillar3.desc": "Tauri v2 桌面端 + Expo 移动端，一套体验覆盖五大系统。",
      "mig.eyebrow": "零门槛切换",
      "mig.title": "一键同步导入你的微软 To Do 数据。",
      "mig.subtitle":
        "不用从零开始。内置微软设备码授权向导，勾选原有清单即可完整迁入本地。",
      "mig.list1": "🚀 产品迭代",
      "mig.list2": "📋 周会与评审",
      "mig.list3": "📚 阅读与学习",
      "mig.count1": "12 条任务",
      "mig.count2": "8 条任务",
      "mig.count3": "15 条任务",
      "mig.tag1": "子步骤",
      "mig.tag2": "截止日期",
      "mig.tag3": "提醒时间",
      "mig.tag4": "重复规则",
      "mig.tag5": "重要星标",
      "mig.tag6": "备注内容",
      "mig.point1": "完整保留清单、子步骤、截止时间、提醒、重复规则与备注",
      "mig.point2": "支持多清单预览勾选与去重，随时安全重跑导入",
      "mig.point3": "本机直连微软 Graph 接口，不经任何第三方中转服务器",
      "themes.eyebrow": "视觉与打磨",
      "themes.title": "14 套原创矢量壁纸，让每个清单都有好心情。",
      "themes.subtitle": "14 套双源原创矢量插画 + 14 套渐变主题，每个清单独立换肤。",
      "wp.alpine": "雪山",
      "wp.aurora": "极光",
      "wp.sakura": "樱暮",
      "wp.dawn": "破晓",
      "wp.lake": "湖光",
      "wp.nebula": "星云",
      "wp.forest": "森林",
      "wp.canyon": "峡谷",
      "wp.sample1": "发布 MacroHard Todo v0.2.1 正式版",
      "wp.sample2": "配置 Claude Code MCP 连接我的待办",
      "ai.eyebrow": "AI 原生协同",
      "ai.title": "一行命令，让 Claude Code 与 Cursor 帮你管待办。",
      "ai.subtitle":
        "零依赖 <code>npx -y macrohard-todo-mcp</code>，经由你的 WebDAV 安全协同，双端自动同步。",
      "ai.point1": "支持 stdio 与 Streamable HTTP 模式，同时附带 <code>todo</code> 命令行工具",
      "ai.point2": "删除任务与新建列表均需人工确认，防止 Agent 误操作",
      "ai.point3": "设置内一键生成脱敏配置，粘贴即可用",
      "ai.docsLink": "阅读完整 AI Agent 桥接指南 →",
      "ai.copy": "复制",
      "ai.copied": "已复制",
      "mobile.eyebrow": "桌面 + 移动全覆盖",
      "mobile.title": "桌面沉稳高效，手机轻巧顺手。",
      "mobile.subtitle": "滑动卡片、滚轮提醒选择器、后台 WebDAV 同步与深色模式，覆盖 Android 与 iOS。",
      "mobile.cap1": "我的一天 · 原创竖屏壁纸",
      "mobile.cap2": "子步骤、提醒与备注详情",
      "mobile.cap3": "深色模式「计划内」分组",
      "dl.eyebrow": "立即获取",
      "dl.title": "全平台免费开源，开箱即用。",
      "dl.subtitle": "GitHub Actions 公开源码构建，附带 SHA256 校验。",
      "dl.win": "NSIS 安装向导与便携 ZIP",
      "dl.macArm": "Apple Silicon 原生 .dmg",
      "dl.macIntel": "Intel 机型 x64 .dmg",
      "dl.linux": "通用 AppImage 与 .deb",
      "dl.android": "独立正式版 APK 直接安装",
      "dl.ios": "未签名 IPA（AltStore / Sideloadly）",
      "dl.get": "下载安装包 →",
      "dl.note":
        "开源软件暂未购买商业签名，首次打开请在 Windows SmartScreen 或 macOS 隐私设置中放行，可用 <code>SHA256SUMS.txt</code> 校验。",
      "footer.mit": "MIT 开源许可 · 与 Microsoft 无关联",
      "footer.releases": "版本下载",
      "footer.changelog": "更新日志",
      "footer.aiDocs": "MCP 指南",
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
