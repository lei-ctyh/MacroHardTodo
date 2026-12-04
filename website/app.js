(() => {
  const I18N = {
    en: {
      "nav.features": "Features",
      "nav.migration": "Migration",
      "nav.themes": "Wallpapers",
      "nav.ai": "AI & MCP",
      "nav.download": "Download",
      "nav.github": "GitHub",
      "hero.title": "MacroHard Todo",
      "hero.subtitle":
        "Open-source, clean, and local-first — the natural next home for Microsoft To Do users.",
      "hero.downloadCta": "Download Free",
      "hero.githubCta": "Star on GitHub",
      "stage.myday": "My Day",
      "live.badge": "Live App · Try Clicking Around",
      "live.reset": "Reset",
      "live.fullscreen": "Full screen ↗",
      "mig.kicker": "One-Click Migration",
      "mig.title": "Bring your old lists right over",
      "mig.subtitle":
        "Coming from Microsoft To Do? No need to start from scratch. Sign in with a device code, preview and pick your lists, and import everything straight to your device — with automatic deduplication.",
      "mig.point1": "Preserves lists, steps, due dates, reminders, repeat rules, and notes",
      "mig.point2": "Preview and select lists before importing, safe to re-run anytime",
      "mig.point3": "Direct machine-to-Microsoft connection — no third-party relay server",
      "migSim.title": "Migrate from Microsoft To Do",
      "migSim.step1": "Configure",
      "migSim.step2": "Authorize",
      "migSim.step3": "Select",
      "migSim.step4": "Done",
      "migSim.clientId": "Microsoft Entra Application Client ID",
      "migSim.howToGet": "How to get a Client ID",
      "migSim.openPortal": "Open Azure Portal",
      "migSim.copyCode": "Copy code",
      "migSim.copied": "Copied",
      "migSim.enterCode": "Enter the code in your browser to finish sign-in...",
      "migSim.reopen": "Reopen",
      "migSim.deselectAll": "Deselect all",
      "migSim.l0": "Tasks",
      "migSim.l1": "🚀 Product Roadmap",
      "migSim.l2": "📋 Weekly Reviews",
      "migSim.l3": "📚 Reading & Notes",
      "migSim.l4": "🛒 Groceries",
      "migSim.doneTitle": "Import complete",
      "migSim.statLists": "New lists",
      "migSim.statTasks": "New tasks",
      "migSim.statSkipped": "Skipped",
      "migSim.prev": "← Back",
      "migSim.cancel": "Cancel",
      "migSim.signIn": "Sign in with Microsoft",
      "migSim.doneBtn": "Done",
      "themes.blue": "Clean, thoughtful visuals",
      "themes.dark": "Give every list a look of its own",
      "themes.cardTitle": "14 original vector wallpapers, styled per list",
      "themes.subtitle":
        "Crisp SVG artwork on desktop paired with portrait WebP on mobile. Pick from 14 vector wallpapers, 14 color themes, or upload any photo of your own.",
      "themes.point1": "14 original vector wallpapers with automatic light & dark text contrast",
      "themes.point2": "14 color themes, customizable per list",
      "themes.point3": "Supports custom local photos synced over WebDAV",
      "wp.alpine": "Alpine",
      "wp.aurora": "Aurora",
      "wp.sakura": "Sakura",
      "wp.dawn": "Dawn",
      "wp.lake": "Lake",
      "wp.nebula": "Nebula",
      "wp.forest": "Forest",
      "wp.canyon": "Canyon",
      "wp.badge": "Live Preview",
      "wp.navImportant": "Important",
      "wp.navPlanned": "Planned",
      "wp.date": "Fri, Dec 4",
      "wp.sample1": "Plan weekly priorities",
      "wp.sample2": "Connect Claude Code via MCP",
      "wp.sample3": "Sync lists over WebDAV",
      "wp.meta1": "Product Roadmap · Today",
      "wp.meta2": "Weekly Reviews · Today",
      "wp.meta3": "Completed",
      "wp.addTask": "Add a task",
      "wp.mobBack": "‹ Lists",
      "ai.blue": "Work faster with AI",
      "ai.dark": "Let Claude Code & Cursor manage your tasks",
      "ai.kicker": "MCP & CLI",
      "ai.title": "One command to connect, auto-synced everywhere",
      "ai.subtitle":
        "Run <code>npx -y macrohard-todo-mcp</code> against your WebDAV folder. Ask your coding agent to add or break down tasks while desktop and phone stay in sync.",
      "ai.point1": "Supports stdio & HTTP MCP modes plus a standalone <code>todo</code> CLI",
      "ai.point2": "Deleting tasks or creating lists/groups asks for confirmation first",
      "ai.point3": "Copy a redacted config snippet right from app Settings",
      "ai.docsLink": "Read AI Bridge Docs →",
      "ai.copy": "Copy",
      "ai.copied": "Copied",
      "grid.blue": "Local-first, without compromises",
      "grid.dark": "Every detail built for real daily use",
      "f1.title": "Local file storage",
      "f1.desc": "No account needed — works offline out of the box. Tasks, attachments, and wallpapers stay on your device with 21-day automatic daily snapshots.",
      "f2.title": "Bring your own WebDAV",
      "f2.desc": "Sync across devices using Jianguoyun, Nextcloud, Synology NAS, or any WebDAV server with safe entity-level conflict merging.",
      "f3.title": "Steps, reminders & repeat",
      "f3.desc": "Break tasks into subtasks, set due dates and native reminders, and schedule daily, weekly, weekday, monthly, or yearly repeats.",
      "f4.title": "Smooth on mobile too",
      "f4.desc": "Native feel on Android and iOS with swipe actions, wheel pickers for reminders and repeats, background sync, and dark mode.",
      "f5.title": "Shortcuts & CLI",
      "f5.desc": "Navigate desktop with keyboard shortcuts and multi-select bulk actions, or manage tasks right from your terminal via the <code>todo</code> CLI.",
      "f6.title": "Open export anytime",
      "f6.desc": "Transparent local data format with one-click JSON and CSV export — zero lock-in, your tasks always stay yours.",
      "mobile.blue": "Desktop and phone, always in sync",
      "mobile.dark": "Capture on the go, continue at your desk",
      "mobile.cap1": "My Day · Portrait wallpapers",
      "mobile.cap2": "Steps, reminders & notes",
      "mobile.cap3": "Planned (Dark mode)",
      "dl.title": "Available on every major platform",
      "dl.dark": "Free, open source, ready out of the box",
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
      "nav.features": "功能介绍",
      "nav.migration": "一键迁移",
      "nav.themes": "原创壁纸",
      "nav.ai": "AI 接入",
      "nav.download": "下载应用",
      "nav.github": "GitHub",
      "hero.title": "MacroHard Todo",
      "hero.subtitle":
        "开源、简洁、安全的本地待办，Microsoft To Do 用户的下一站。",
      "hero.downloadCta": "立即下载",
      "hero.githubCta": "GitHub 点亮 Star",
      "stage.myday": "我的一天",
      "live.badge": "真实界面 · 可直接点击体验",
      "live.reset": "重置",
      "live.fullscreen": "全屏 ↗",
      "mig.kicker": "一键迁移",
      "mig.title": "旧清单直接迁过来",
      "mig.subtitle":
        "如果你之前在用 Microsoft To Do，不用从头建表。通过设备码登录后预览并勾选列表，原有任务、子步骤、截止时间、提醒、重复规则与备注会直接导入本地，重复执行也会自动去重。",
      "mig.point1": "完整保留清单、子步骤、提醒、重复规则与备注",
      "mig.point2": "导入前自由勾选预览，重复导入自动去重",
      "mig.point3": "本机直连微软接口，数据不经过任何第三方服务器",
      "migSim.title": "从微软 To Do 迁移",
      "migSim.step1": "配置",
      "migSim.step2": "授权",
      "migSim.step3": "选择",
      "migSim.step4": "完成",
      "migSim.clientId": "Microsoft Entra 应用客户端 ID",
      "migSim.howToGet": "如何获取客户端 ID",
      "migSim.openPortal": "打开 Azure Portal",
      "migSim.copyCode": "复制代码",
      "migSim.copied": "已复制",
      "migSim.enterCode": "请在浏览器输入代码完成登录...",
      "migSim.reopen": "重新打开",
      "migSim.deselectAll": "取消全选",
      "migSim.l0": "Tasks",
      "migSim.l1": "🚀 产品迭代",
      "migSim.l2": "📋 周会与评审",
      "migSim.l3": "📚 阅读与学习",
      "migSim.l4": "🛒 采购清单",
      "migSim.doneTitle": "导入完成",
      "migSim.statLists": "新建列表",
      "migSim.statTasks": "新建任务",
      "migSim.statSkipped": "跳过重复",
      "migSim.prev": "← 上一步",
      "migSim.cancel": "取消",
      "migSim.signIn": "登录微软账号",
      "migSim.doneBtn": "完成",
      "themes.blue": "清爽耐看的视觉体验",
      "themes.dark": "每个清单都能换成喜欢的样子",
      "themes.cardTitle": "14 套原创壁纸，按清单换肤",
      "themes.subtitle":
        "桌面端采用高清矢量 SVG，手机端配套竖屏 WebP，放大不糊、加载轻快；除了内置壁纸和 14 套纯色主题，也支持上传自己的图片。",
      "themes.point1": "14 套原创矢量壁纸，浅色与深色模式自动适配",
      "themes.point2": "14 套主题色方案，每个清单独立设置外观",
      "themes.point3": "支持本地自定义图片，并可通过 WebDAV 同步",
      "wp.alpine": "雪山",
      "wp.aurora": "极光",
      "wp.sakura": "樱暮",
      "wp.dawn": "破晓",
      "wp.lake": "湖光",
      "wp.nebula": "星云",
      "wp.forest": "森林",
      "wp.canyon": "峡谷",
      "wp.badge": "实时预览",
      "wp.navImportant": "重要",
      "wp.navPlanned": "计划内",
      "wp.date": "12月4日，周五",
      "wp.sample1": "整理本周工作计划",
      "wp.sample2": "给 Claude Code 接上待办 MCP",
      "wp.sample3": "同步坚果云 WebDAV 清单",
      "wp.meta1": "产品迭代 · 今天",
      "wp.meta2": "周会与评审 · 今天",
      "wp.meta3": "已完成",
      "wp.addTask": "添加任务",
      "wp.mobBack": "‹ 列表",
      "ai.blue": "AI 助你事半功倍",
      "ai.dark": "让 Claude Code 和 Cursor 帮你管待办",
      "ai.kicker": "MCP & CLI",
      "ai.title": "一行命令接入，双端自动同步",
      "ai.subtitle":
        "通过 <code>npx -y macrohard-todo-mcp</code> 读写同一份 WebDAV 数据，写代码时顺口让 AI 记下待办、拆解子步骤，电脑和手机随即同步更新。",
      "ai.point1": "支持 stdio 与 HTTP 两种 MCP 模式，附带独立 <code>todo</code> 命令行",
      "ai.point2": "删任务、新建列表或分组都会先确认，避免 AI 误操作",
      "ai.point3": "应用设置内直接生成脱敏配置，复制贴上就能用",
      "ai.docsLink": "查看 AI 接入文档 →",
      "ai.copy": "复制",
      "ai.copied": "已复制",
      "grid.blue": "本地优先，好用不妥协",
      "grid.dark": "日常用到的细节，全都准备好了",
      "f1.title": "本地文件存储",
      "f1.desc": "不用注册账号，断网打开就能用。任务、附件与壁纸都留在本地目录，桌面端自动保留 21 天每日快照。",
      "f2.title": "自带 WebDAV 同步",
      "f2.desc": "支持坚果云、Nextcloud、群晖 NAS 或任意 WebDAV 服务，实体级合并冲突，多端协作不丢数据。",
      "f3.title": "子步骤、提醒与重复",
      "f3.desc": "支持拆解任务步骤、设置截止时间与系统提醒，以及按天、周、工作日、月、年灵活循环。",
      "f4.title": "手机端同样顺手",
      "f4.desc": "Android 与 iOS 原生手感，支持卡片左滑操作、滚轮选提醒与重复周期、后台定时同步和深色模式。",
      "f5.title": "快捷键与命令行",
      "f5.desc": "桌面端支持键盘导航与批量多选操作，同时提供独立 <code>todo</code> CLI，终端里也能顺手查任务、加待办。",
      "f6.title": "随时导出，告别绑定",
      "f6.desc": "开放透明的数据格式，支持随时导出完整 JSON 或 CSV 表格，你的待办永远完全属于你。",
      "mobile.blue": "电脑和手机，始终一致",
      "mobile.dark": "随手记一笔，回到电脑已经同步好",
      "mobile.cap1": "我的一天 · 竖屏壁纸",
      "mobile.cap2": "子步骤、提醒与备注",
      "mobile.cap3": "计划内（深色模式）",
      "dl.title": "支持所有主流平台",
      "dl.dark": "免费开源，开箱即用",
      "dl.subtitle": "MIT 开源免费。所有安装包均由 GitHub Actions 从公开源码构建，并附带 SHA256 校验文件。",
      "dl.win": "NSIS 安装包与绿色压缩包",
      "dl.macArm": "Apple Silicon 原生 .dmg",
      "dl.macIntel": "Intel 机型 x64 .dmg",
      "dl.linux": "通用 AppImage 与 .deb",
      "dl.android": "独立 APK 直接安装",
      "dl.ios": "未签名 IPA（AltStore / Sideloadly）",
      "dl.get": "立即下载 →",
      "dl.note":
        "个人开源项目暂未购买商业签名，首次打开在 Windows SmartScreen 或 macOS 隐私设置里放行即可，可用 <code>SHA256SUMS.txt</code> 核对文件。",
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

  let currentCodeTab = "mcp";
  let currentWp = "alpine";
  let liveLoadedLang = null;

  function detectOS() {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes("android")) return "android";
    if (/iphone|ipad|ipod/.test(ua)) return "ios";
    if (ua.includes("mac os") || ua.includes("macintosh")) return "macos";
    if (ua.includes("win")) return "windows";
    if (ua.includes("linux")) return "linux";
    return null;
  }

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
    document.title =
      lang === "zh"
        ? "MacroHard Todo — 本地优先的跨平台待办"
        : "MacroHard Todo — Local-First To-Do App";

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

    if (typeof refreshMigUI === "function") refreshMigUI();
    updateLiveDemo(false);
  }

  // Language switcher
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang");
      if (lang === "en" || lang === "zh") applyLanguage(lang);
    });
  });

  // Reset interactive Hero demo
  const resetLiveBtn = document.getElementById("live-reset-btn");
  if (resetLiveBtn) {
    resetLiveBtn.addEventListener("click", () => {
      updateLiveDemo(true);
    });
  }

  // Interactive wallpaper pill tabs (syncs PC desktop SVG + Mobile portrait SVG)
  document.querySelectorAll(".wp-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentWp = tab.getAttribute("data-wp") || "alpine";
      const tone = tab.getAttribute("data-tone") || "light";
      document.querySelectorAll(".wp-tab").forEach((t) => t.classList.toggle("active", t === tab));

      const pcCanvas = document.getElementById("wp-pc-canvas");
      const mobScreen = document.getElementById("wp-mob-screen");
      const nameEl = document.getElementById("wp-live-name");

      if (pcCanvas) {
        pcCanvas.style.backgroundImage = `url('./assets/backgrounds/${currentWp}.svg')`;
        pcCanvas.classList.toggle("tone-dark", tone === "dark");
        pcCanvas.classList.toggle("tone-light", tone !== "dark");
      }
      if (mobScreen) {
        mobScreen.style.backgroundImage = `url('./assets/backgrounds/mobile/${currentWp}.svg')`;
        mobScreen.classList.toggle("tone-dark", tone === "dark");
        mobScreen.classList.toggle("tone-light", tone !== "dark");
      }
      if (nameEl) {
        nameEl.textContent = I18N[currentLang][`wp.${currentWp}`] || currentWp;
      }
    });
  });

  // Clicking a task in the wallpaper preview toggles completion on BOTH PC & Mobile
  document.querySelectorAll(".wp-task-row[data-wp-task]").forEach((row) => {
    row.addEventListener("click", () => {
      const idx = row.getAttribute("data-wp-task");
      const nowDone = !row.classList.contains("is-done");
      row.classList.toggle("is-done", nowDone);
      row.querySelector(".wp-circle")?.classList.toggle("checked", nowDone);
      row.querySelector(".wp-task-name")?.classList.toggle("done", nowDone);

      const mobRow = document.querySelector(`.wp-mob-item[data-wp-mob-task="${idx}"]`);
      if (mobRow) {
        mobRow.classList.toggle("is-done", nowDone);
        mobRow.querySelector(".wp-mob-circle")?.classList.toggle("checked", nowDone);
        mobRow.querySelector(".wp-mob-text")?.classList.toggle("done", nowDone);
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

  // =========================================
  // NATIVE INTERACTIVE MIGRATION WIZARD DEMO
  // =========================================
  const HAND_OPEN_SVG = `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M11 3.5C11 2.4 11.9 1.5 13 1.5C14.1 1.5 15 2.4 15 3.5V12.2C15.5 11.7 16.2 11.4 17 11.4C18.1 11.4 19 12.2 19.1 13.2C19.6 12.7 20.3 12.4 21.1 12.4C22.2 12.4 23.1 13.2 23.2 14.3C23.7 14 24.3 13.8 25 13.8C26.2 13.8 27.1 14.8 27.1 16V20.8C27.1 25.3 23.8 28.8 19.3 28.8H14.8C12 28.8 9.6 27.2 8.2 24.7L5.1 19.1C4.5 18 4.8 16.6 5.8 15.9C6.8 15.2 8.2 15.5 9 16.5L11 19V3.5Z" fill="#FFFFFF" stroke="#111827" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M15 12.2V16.8M19.1 13.2V17.4M23.2 14.3V18" stroke="#111827" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;

  const HAND_CLICK_SVG = `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M11.2 7.2C11.2 5.9 12.2 4.9 13.4 4.9C14.6 4.9 15.5 5.9 15.5 7.2V13.2C16 12.7 16.7 12.4 17.5 12.4C18.6 12.4 19.4 13.2 19.6 14.2C20.1 13.7 20.8 13.4 21.5 13.4C22.6 13.4 23.4 14.2 23.6 15.2C24.1 14.9 24.6 14.8 25.2 14.8C26.4 14.8 27.3 15.7 27.3 16.9V21.2C27.3 25.5 24 28.8 19.6 28.8H15.2C12.4 28.8 10 27.3 8.6 24.9L5.6 19.6C5 18.5 5.3 17.2 6.3 16.5C7.3 15.9 8.6 16.2 9.4 17.1L11.2 19.3V7.2Z" fill="#FFFFFF" stroke="#111827" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12.2 9.4C13 9 13.9 9 14.6 9.4" stroke="#111827" stroke-width="1.45" stroke-linecap="round"/>
    <path d="M15.5 13.2V17.4M19.6 14.2V18M23.6 15.2V18.6" stroke="#111827" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;

  const CHECK_SMALL_SVG = `<svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2.2 6.2 4.8 8.8 9.8 3.5"/></svg>`;

  const migStage = document.getElementById("mig-stage");
  const migCursor = document.getElementById("mig-cursor");
  const migRipple = document.getElementById("mig-ripple");
  const migPrevBtn = document.getElementById("mig-prev-btn");
  const migCancelBtn = document.getElementById("mig-cancel-btn");
  const migPrimaryBtn = document.getElementById("mig-primary-btn");
  const migCopyBtn = document.getElementById("mig-copy-btn");
  const migCopyLabel = document.getElementById("mig-copy-label");
  const migSummary = document.getElementById("mig-summary-text");
  const migStatLists = document.getElementById("mig-stat-lists");
  const migStatTasks = document.getElementById("mig-stat-tasks");

  let migStep = 0;
  let migCopied = false;
  let migPausedUntil = 0;
  let migLoopToken = 0;
  let migVisible = true;
  let cursorPos = { x: 240, y: 200 };

  function getMigSelection() {
    const boxes = [...document.querySelectorAll('#mig-list-picker input[type="checkbox"]')];
    let selectedLists = 0;
    let customLists = 0;
    let totalTasks = 0;
    boxes.forEach((cb, i) => {
      if (cb.checked) {
        selectedLists += 1;
        if (i > 0) customLists += 1;
        totalTasks += Number(cb.getAttribute("data-count") || 0);
      }
    });
    return { selectedLists, totalLists: boxes.length, customLists, totalTasks };
  }

  function refreshMigUI() {
    if (!migStage) return;
    const dict = I18N[currentLang];
    const sel = getMigSelection();

    document.querySelectorAll(".mig-step").forEach((el) => {
      const idx = Number(el.getAttribute("data-mig-step"));
      const isDone = idx < migStep;
      const isActive = idx === migStep;
      el.classList.toggle("done", isDone);
      el.classList.toggle("active", isActive);
      const dot = el.querySelector(".mig-step-dot");
      if (dot) dot.innerHTML = isDone ? CHECK_SMALL_SVG : String(idx + 1);
    });

    document.querySelectorAll(".mig-panel").forEach((panel) => {
      panel.classList.toggle("active", Number(panel.getAttribute("data-mig-panel")) === migStep);
    });

    if (migSummary) {
      migSummary.textContent =
        currentLang === "zh"
          ? `已选 ${sel.selectedLists} / ${sel.totalLists} 个列表 · ${sel.totalTasks} 条任务`
          : `${sel.selectedLists} / ${sel.totalLists} lists · ${sel.totalTasks} tasks`;
    }

    if (migCopyLabel) {
      migCopyLabel.textContent = migCopied ? dict["migSim.copied"] : dict["migSim.copyCode"];
    }

    if (migStatLists) migStatLists.textContent = String(sel.customLists);
    if (migStatTasks) migStatTasks.textContent = String(sel.totalTasks);

    if (migPrevBtn && migCancelBtn && migPrimaryBtn) {
      if (migStep === 0) {
        migPrevBtn.style.display = "none";
        migCancelBtn.style.display = "";
        migPrimaryBtn.style.display = "";
        migPrimaryBtn.textContent = dict["migSim.signIn"];
      } else if (migStep === 1) {
        migPrevBtn.style.display = "none";
        migCancelBtn.style.display = "";
        migPrimaryBtn.style.display = "none";
      } else if (migStep === 2) {
        migPrevBtn.style.display = "";
        migCancelBtn.style.display = "none";
        migPrimaryBtn.style.display = "";
        migPrimaryBtn.textContent =
          currentLang === "zh"
            ? `导入所选 (${sel.totalTasks})`
            : `Import selected (${sel.totalTasks})`;
      } else {
        migPrevBtn.style.display = "none";
        migCancelBtn.style.display = "none";
        migPrimaryBtn.style.display = "";
        migPrimaryBtn.textContent = dict["migSim.doneBtn"];
      }
    }
  }

  function setMigStep(nextStep) {
    migStep = nextStep;
    if (migStep !== 1) migCopied = false;
    refreshMigUI();
  }

  function resetMigLists() {
    document.querySelectorAll('#mig-list-picker input[type="checkbox"]').forEach((cb) => {
      cb.checked = true;
    });
  }

  function moveCursorTo(targetEl, offsetX = 0, offsetY = 0) {
    if (!migStage || !migCursor || !targetEl) return null;
    const sr = migStage.getBoundingClientRect();
    const tr = targetEl.getBoundingClientRect();
    if (tr.width === 0 || tr.height === 0) return null;
    const x = Math.round(tr.left - sr.left + tr.width * 0.5 + offsetX);
    const y = Math.round(tr.top - sr.top + tr.height * 0.5 + offsetY);
    cursorPos = { x, y };
    migCursor.classList.remove("is-pressing");
    migCursor.innerHTML = HAND_OPEN_SVG;
    migCursor.style.opacity = "1";
    migCursor.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(0deg) scale(1)`;
    return cursorPos;
  }

  const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));

  async function animateClick(targetEl, token, onClickAction, offsetX = 0, offsetY = 0) {
    if (token !== migLoopToken) return false;
    const pos = moveCursorTo(targetEl, offsetX, offsetY);
    if (!pos) return false;
    await waitMs(680);
    if (token !== migLoopToken) return false;

    targetEl.classList.add("is-hover");
    await waitMs(130);
    if (token !== migLoopToken) return false;

    // Bend finger + press button + fire blue ripple
    migCursor.classList.add("is-pressing");
    migCursor.innerHTML = HAND_CLICK_SVG;
    migCursor.style.transform = `translate3d(${pos.x}px, ${pos.y + 2}px, 0) rotate(-7deg) scale(0.95)`;
    targetEl.classList.add("is-pressed");

    if (migRipple) {
      migRipple.style.setProperty("--rx", `${pos.x}px`);
      migRipple.style.setProperty("--ry", `${pos.y}px`);
      migRipple.classList.remove("play");
      void migRipple.offsetWidth;
      migRipple.classList.add("play");
    }

    await waitMs(150);
    if (token !== migLoopToken) return false;

    if (onClickAction) onClickAction();
    targetEl.classList.remove("is-pressed");
    targetEl.classList.remove("is-hover");

    migCursor.classList.remove("is-pressing");
    migCursor.innerHTML = HAND_OPEN_SVG;
    migCursor.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(0deg) scale(1)`;
    return true;
  }

  async function runMigAutoplay() {
    if (!migStage || !migCursor) return;
    const token = ++migLoopToken;
    migCursor.innerHTML = HAND_OPEN_SVG;

    while (token === migLoopToken) {
      if (!migVisible || Date.now() < migPausedUntil) {
        if (migCursor) migCursor.style.opacity = "0";
        await waitMs(400);
        continue;
      }

      // Step 0: Configure -> click "Sign in with Microsoft"
      resetMigLists();
      setMigStep(0);
      await waitMs(900);
      if (token !== migLoopToken || Date.now() < migPausedUntil) continue;

      const ok1 = await animateClick(migPrimaryBtn, token, () => setMigStep(1));
      if (!ok1 || token !== migLoopToken || Date.now() < migPausedUntil) continue;

      // Step 1: Authorize -> click "Copy code"
      await waitMs(650);
      if (token !== migLoopToken || Date.now() < migPausedUntil) continue;
      const ok2 = await animateClick(migCopyBtn, token, () => {
        migCopied = true;
        refreshMigUI();
      });
      if (!ok2 || token !== migLoopToken || Date.now() < migPausedUntil) continue;

      // Wait briefly for simulated browser auth to complete -> Step 2: Select
      await waitMs(1250);
      if (token !== migLoopToken || Date.now() < migPausedUntil) continue;
      setMigStep(2);

      // Step 2: Uncheck "Groceries" row so counter updates live 40 -> 35
      await waitMs(800);
      if (token !== migLoopToken || Date.now() < migPausedUntil) continue;
      const rowToggle = document.getElementById("mig-row-toggle");
      const cbToggle = document.getElementById("mig-cb-toggle");
      const ok3 = await animateClick(
        rowToggle,
        token,
        () => {
          if (cbToggle) cbToggle.checked = false;
          refreshMigUI();
        },
        -80,
        0,
      );
      if (!ok3 || token !== migLoopToken || Date.now() < migPausedUntil) continue;

      // Click "Import selected (35)" -> Step 3: Done
      await waitMs(650);
      if (token !== migLoopToken || Date.now() < migPausedUntil) continue;
      const ok4 = await animateClick(migPrimaryBtn, token, () => setMigStep(3));
      if (!ok4 || token !== migLoopToken || Date.now() < migPausedUntil) continue;

      // Savor completion stats, then click "Done" to loop cleanly
      await waitMs(2200);
      if (token !== migLoopToken || Date.now() < migPausedUntil) continue;
      await animateClick(migPrimaryBtn, token, () => {
        resetMigLists();
        setMigStep(0);
      });
      await waitMs(600);
    }
  }

  function pauseMigAutoplay(ms = 6000) {
    migPausedUntil = Date.now() + ms;
    if (migCursor) migCursor.style.opacity = "0";
  }

  // Allow users to click steps, checkboxes, or buttons manually anytime
  if (migStage) {
    document.querySelectorAll(".mig-step").forEach((btn) => {
      btn.addEventListener("click", () => {
        pauseMigAutoplay();
        setMigStep(Number(btn.getAttribute("data-mig-step")));
      });
    });

    if (migCopyBtn) {
      migCopyBtn.addEventListener("click", () => {
        pauseMigAutoplay();
        migCopied = true;
        refreshMigUI();
      });
    }

    if (migPrevBtn) {
      migPrevBtn.addEventListener("click", () => {
        pauseMigAutoplay();
        setMigStep(0);
      });
    }

    if (migPrimaryBtn) {
      migPrimaryBtn.addEventListener("click", () => {
        pauseMigAutoplay();
        if (migStep === 0) setMigStep(1);
        else if (migStep === 2) setMigStep(3);
        else if (migStep === 3) {
          resetMigLists();
          setMigStep(0);
        }
      });
    }

    document.querySelectorAll('#mig-list-picker input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        pauseMigAutoplay();
        refreshMigUI();
      });
    });

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          migVisible = entries.some((e) => e.isIntersecting);
        },
        { threshold: 0.25 },
      );
      obs.observe(migStage);
    }
  }

  applyLanguage(currentLang);
  runMigAutoplay();
})();
