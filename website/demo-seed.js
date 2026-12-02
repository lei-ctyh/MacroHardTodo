(() => {
  const LS_KEY = "macrohard-todo-db";
  const SEEDED_LANG_KEY = "mht-web-demo-lang";

  const params = new URLSearchParams(window.location.search);
  const reqLang = params.get("lang");
  const forceReset = params.get("reset") === "1";

  const lang =
    reqLang === "zh" || reqLang === "zh-CN"
      ? "zh-CN"
      : reqLang === "en"
        ? "en"
        : (navigator.language || "").toLowerCase().startsWith("zh")
          ? "zh-CN"
          : "en";

  const existing = localStorage.getItem(LS_KEY);
  const prevSeedLang = localStorage.getItem(SEEDED_LANG_KEY);
  // Seed when empty, explicitly reset, or switching demo language before user edits
  if (existing && !forceReset && (!reqLang || prevSeedLang === lang)) {
    return;
  }

  function isoOffset(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const isZh = lang === "zh-CN";
  const now = Date.now();
  const yesterdayTs = now - 86400_000;
  const today = isoOffset(0);
  const yesterday = isoOffset(-1);
  const tomorrow = isoOffset(1);
  const in3Days = isoOffset(3);
  const reminderToday = new Date();
  reminderToday.setHours(16, 30, 0, 0);
  const deviceId = "web-demo";

  const db = {
    version: 3,
    deviceId,
    groups: [
      {
        id: "grp_work",
        name: isZh ? "工作项目" : "Work & Projects",
        order: 0,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
      {
        id: "grp_life",
        name: isZh ? "生活与个人" : "Personal & Life",
        order: 1,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
    ],
    lists: [
      {
        id: "list_default",
        name: isZh ? "任务" : "Tasks",
        order: 0,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
      {
        id: "list_product",
        name: isZh ? "🚀 产品迭代" : "🚀 Roadmap",
        groupId: "grp_work",
        order: 0,
        theme: { preset: "aurora" },
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
      {
        id: "list_reviews",
        name: isZh ? "📋 周会与评审" : "📋 Reviews",
        groupId: "grp_work",
        order: 1,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
      {
        id: "list_reading",
        name: isZh ? "📚 阅读与学习" : "📚 Reading",
        groupId: "grp_life",
        order: 0,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
      {
        id: "list_shopping",
        name: isZh ? "🛒 采购清单" : "🛒 Groceries",
        groupId: "grp_life",
        order: 1,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
      },
    ],
    tasks: [
      {
        id: "task_try",
        listId: "list_product",
        title: isZh
          ? "👋 欢迎试玩 MacroHard Todo（点我展开右侧详情）"
          : "👋 Try MacroHard Todo live (click to open details)",
        notes: isZh
          ? "你可以自由勾选子步骤、在底部添加任务、点击右上角「⋯」切换 14 套原创矢量壁纸，或前往「设置」切换深色模式与查看 AI MCP 配置。"
          : "Feel free to check off subtasks, add new tasks below, click '…' to try all 14 vector wallpapers, or open Settings for Dark Mode and AI MCP setup.",
        completed: false,
        createdAt: yesterdayTs,
        updatedAt: now - 600_000,
        updatedBy: deviceId,
        dueDate: today,
        dueTime: "18:00",
        reminderAt: reminderToday.getTime(),
        importance: "high",
        myDay: today,
        tags: isZh ? ["试玩", "开源"] : ["demo", "open-source"],
        steps: [
          {
            id: "s1",
            title: isZh ? "点击右侧「⋯」体验 14 套原创矢量壁纸" : "Click '…' to try 14 original SVG wallpapers",
            completed: true,
            order: 0,
            updatedAt: yesterdayTs,
          },
          {
            id: "s2",
            title: isZh ? "在底部快速添加一条自己的待办" : "Add a task using the quick-add bar below",
            completed: false,
            order: 1,
            updatedAt: yesterdayTs,
          },
          {
            id: "s3",
            title: isZh ? "打开左上角头像 → 设置，体验暗色模式与 AI 引导" : "Open Settings to try Dark Mode & AI MCP guide",
            completed: false,
            order: 2,
            updatedAt: yesterdayTs,
          },
        ],
        order: 0,
      },
      {
        id: "task_review",
        listId: "list_reviews",
        title: isZh ? "整理 Q4 架构评审会议纪要" : "Summarize Q4 architecture review notes",
        completed: false,
        createdAt: yesterdayTs,
        updatedAt: now - 3600_000,
        updatedBy: deviceId,
        dueDate: today,
        importance: "normal",
        myDay: today,
        recurrence: { freq: "weekly", interval: 1 },
        steps: [
          {
            id: "sr1",
            title: isZh ? "汇总 WebDAV 实体级 LWW 合并方案" : "Document WebDAV entity-level LWW merge",
            completed: true,
            order: 0,
            updatedAt: yesterdayTs,
          },
          {
            id: "sr2",
            title: isZh ? "同步移动端后台定时任务评审结论" : "Share mobile background sync findings",
            completed: false,
            order: 1,
            updatedAt: yesterdayTs,
          },
        ],
        order: 1,
      },
      {
        id: "task_mcp",
        listId: "list_product",
        title: isZh ? "配置 Claude Code MCP 连接我的待办" : "Connect Claude Code via MCP Bridge",
        notes: isZh
          ? "运行 npx -y macrohard-todo-mcp 即可通过 WebDAV 协同维护任务。"
          : "Run npx -y macrohard-todo-mcp to manage tasks over WebDAV.",
        completed: false,
        createdAt: yesterdayTs,
        updatedAt: now - 1800_000,
        updatedBy: deviceId,
        dueDate: tomorrow,
        importance: "high",
        myDay: today,
        steps: [],
        order: 2,
      },
      {
        id: "task_book",
        listId: "list_reading",
        title: isZh
          ? "阅读《Designing Data-Intensive Applications》第 5 章"
          : "Read Designing Data-Intensive Applications Ch. 5",
        completed: false,
        createdAt: yesterdayTs,
        updatedAt: now - 5400_000,
        updatedBy: deviceId,
        dueDate: in3Days,
        importance: "normal",
        myDay: today,
        steps: [],
        order: 3,
      },
      {
        id: "task_done",
        listId: "list_product",
        title: isZh ? "从 Microsoft To Do 一键迁移历史清单" : "One-click migrate lists from Microsoft To Do",
        completed: true,
        completedAt: now - 7200_000,
        createdAt: yesterdayTs,
        updatedAt: now - 7200_000,
        updatedBy: deviceId,
        importance: "normal",
        myDay: today,
        steps: [],
        order: 4,
      },
      {
        id: "task_overdue",
        listId: "list_shopping",
        title: isZh ? "补充手冲咖啡豆与燕麦奶" : "Restock pour-over coffee beans & oat milk",
        completed: false,
        createdAt: yesterdayTs - 86400_000,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
        dueDate: yesterday,
        importance: "normal",
        steps: [],
        order: 5,
      },
      {
        id: "task_widget",
        listId: "list_product",
        title: isZh ? "规划移动端小组件与日历视图原型" : "Design mobile widgets & calendar view",
        completed: false,
        createdAt: yesterdayTs,
        updatedAt: yesterdayTs,
        updatedBy: deviceId,
        dueDate: tomorrow,
        importance: "high",
        steps: [],
        order: 6,
      },
    ],
    shared: {
      profile: {
        value: { name: "MacroHard Todo", subtitle: isZh ? "在线交互演示" : "Interactive Web Demo" },
        updatedAt: now,
        updatedBy: deviceId,
      },
      mydayTheme: {
        value: { preset: "alpine" },
        updatedAt: now,
        updatedBy: deviceId,
      },
    },
    settings: {
      theme: "light",
      language: lang,
      confirmBeforeDelete: true,
      soundOnComplete: true,
      addNewOnTop: true,
      starMovesToTop: true,
      weekStartsOn: 1,
      smartLists: { important: true, planned: true, all: true, completed: true },
      autoHideEmptySmartLists: false,
      showDueTodayInMyDay: false,
      reminderEnabled: true,
      appBadgeMode: "myday",
      autoPurgeCompletedDays: 0,
      webdavUrl: isZh
        ? "https://dav.jianguoyun.com/dav/MacroHardTodo"
        : "https://dav.example.com/dav/MacroHardTodo",
      webdavUser: "alex@example.com",
      webdavEncrypt: false,
      sidebarWidth: 244,
    },
  };

  try {
    localStorage.setItem(LS_KEY, JSON.stringify(db));
    localStorage.setItem("mht-device-id", deviceId);
    localStorage.setItem(SEEDED_LANG_KEY, lang);
  } catch {}
})();
