import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  Alert,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUp,
  Bell,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Repeat,
  SlidersHorizontal,
  Star,
  Sun,
  X,
} from "lucide-react-native";
import {
  DEFAULT_LIST_ID,
  THEME_COLORS,
  UNGROUPED_SECTION_KEY,
  activeGroups,
  activeLists,
  completedTasksForView,
  defaultCollapsedSections,
  describeRecurrence,
  displayListName,
  dueDateLabel,
  formatTimestamp,
  listById,
  listSections,
  moveList,
  parseGradientStops,
  presetTone,
  resolveThemeBackgroundWith,
  sectionsForView,
  smartTheme,
  smartThemeKey,
  sortTasks,
  splitLeadingEmoji,
  tasksForView,
  themeAccent,
  todayISO,
  viewKey,
  type ListTheme,
  type MessageKey,
  type PlannedBucketKey,
  type RecurrenceRule,
  type SmartViewId,
  type Task,
  type View as TodoView,
} from "@macrohard-todo/core";
import { mobileAdapter } from "../../src/adapter/mobileAdapter";
import { DatePickerSheet } from "../../src/components/DatePickerSheet";
import { DraggableTaskList } from "../../src/components/DraggableTaskList";
import { MoveToListSheet } from "../../src/components/MoveToListSheet";
import { ReminderPickerSheet } from "../../src/components/ReminderPickerSheet";
import {
  ensureNotificationPermissionWithAlert,
  syncNotificationsAndBadgeNow,
} from "../../src/notifications/scheduler";
import { RepeatPickerSheet } from "../../src/components/RepeatPickerSheet";
import { SwipeableTaskCard } from "../../src/components/SwipeableTaskCard";
import { ViewMenuSheet } from "../../src/components/ViewMenuSheet";
import { useI18n } from "../../src/hooks/useI18n";
import { useMobileStore } from "../../src/store/useMobileStore";
import { PRESET_BACKGROUNDS } from "../../src/theme/backgrounds";
import { usePalette } from "../../src/theme/colors";

const SMART_TITLE_KEYS: Record<SmartViewId, MessageKey> = {
  myday: "view.myday",
  important: "view.important",
  planned: "view.planned",
  all: "view.all",
  completed: "view.completed",
};

const SMART_DEFAULT_GRADIENTS: Record<
  SmartViewId,
  {
    colors: [string, string, ...string[]];
    light: boolean;
    accent: string;
    darkAccent: string;
  }
> = {
  myday: {
    colors: ["#3c66b8", "#5a80cc", "#7296db"],
    light: false,
    accent: "#2564cf",
    darkAccent: "#788cde",
  },
  important: {
    colors: ["#f5e2e9", "#f0d6e0", "#e6c8d4"],
    light: true,
    accent: "#b3446c",
    darkAccent: "#df8fa8",
  },
  planned: {
    colors: ["#e0f5ee", "#d6f0e6", "#c8e6da"],
    light: true,
    accent: "#11695b",
    darkAccent: "#68b5a6",
  },
  all: {
    colors: ["#dc7f9b", "#d16a8a", "#c05677"],
    light: false,
    accent: "#b8486c",
    darkAccent: "#df8fa8",
  },
  completed: {
    colors: ["#8797a5", "#7a8a99", "#6c7c8a"],
    light: false,
    accent: "#566573",
    darkAccent: "#94a3b8",
  },
};

const PLANNED_FILTERS: { key: "all" | PlannedBucketKey; labelKey: MessageKey }[] = [
  { key: "all", labelKey: "view.all" },
  { key: "overdue", labelKey: "section.overdueShort" },
  { key: "today", labelKey: "section.today" },
  { key: "tomorrow", labelKey: "section.tomorrow" },
  { key: "next5", labelKey: "section.next5" },
  { key: "later", labelKey: "section.laterShort" },
];

function parseViewParam(raw: string): TodoView {
  if (raw.startsWith("smart:")) {
    return { type: "smart", id: raw.slice(6) as SmartViewId };
  }
  if (raw.startsWith("list:")) {
    return { type: "list", id: raw.slice(5) };
  }
  return { type: "smart", id: "myday" };
}

export default function TaskListScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const { locale, t } = useI18n();
  const db = useMobileStore((s) => s.db);
  const sync = useMobileStore((s) => s.sync);
  const syncNow = useMobileStore((s) => s.syncNow);
  const addTask = useMobileStore((s) => s.addTask);
  const toggleComplete = useMobileStore((s) => s.toggleComplete);
  const toggleImportance = useMobileStore((s) => s.toggleImportance);
  const setMyDay = useMobileStore((s) => s.setMyDay);
  const updateTask = useMobileStore((s) => s.updateTask);
  const deleteTask = useMobileStore((s) => s.deleteTask);
  const reorderTasks = useMobileStore((s) => s.reorderTasks);
  const reorderTaskIds = useMobileStore((s) => s.reorderTaskIds);
  const toggleSection = useMobileStore((s) => s.toggleSection);
  const setSort = useMobileStore((s) => s.setSort);
  const setListTheme = useMobileStore((s) => s.setListTheme);
  const setShared = useMobileStore((s) => s.setShared);
  const renameList = useMobileStore((s) => s.renameList);
  const deleteList = useMobileStore((s) => s.deleteList);
  const reorganizeLists = useMobileStore((s) => s.reorganizeLists);
  const ensureAttachment = useMobileStore((s) => s.ensureAttachment);

  const quickInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const quickOpenRef = useRef(false);
  const anyQuickPickerOpenRef = useRef(false);
  const suppressAutoCloseRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const [quickTitle, setQuickTitle] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickMyDay, setQuickMyDay] = useState(false);
  const [quickImportant, setQuickImportant] = useState(false);
  const [quickDueDate, setQuickDueDate] = useState<string | undefined>(undefined);
  const [quickDueTime, setQuickDueTime] = useState<string | undefined>(undefined);
  const [quickReminderAt, setQuickReminderAt] = useState<number | undefined>(
    undefined,
  );
  const [quickRecurrence, setQuickRecurrence] = useState<
    RecurrenceRule | undefined
  >(undefined);
  const [quickDuePickerOpen, setQuickDuePickerOpen] = useState(false);
  const [quickReminderPickerOpen, setQuickReminderPickerOpen] = useState(false);
  const [quickRepeatPickerOpen, setQuickRepeatPickerOpen] = useState(false);

  const [plannedFilter, setPlannedFilter] = useState<"all" | PlannedBucketKey>(
    "all",
  );
  const [moveTarget, setMoveTarget] = useState<Task | null>(null);
  const [isDraggingTask, setIsDraggingTask] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [customImageUri, setCustomImageUri] = useState<string | undefined>(
    undefined,
  );

  const view = useMemo(() => parseViewParam(String(id ?? "smart:myday")), [id]);
  const vKey = viewKey(view);
  const list = view.type === "list" ? listById(db, view.id) : undefined;
  const title =
    view.type === "smart"
      ? t(SMART_TITLE_KEYS[view.id])
      : displayListName(list, locale);
  const titleSplit = useMemo(
    () =>
      view.type === "list" && view.id !== DEFAULT_LIST_ID
        ? splitLeadingEmoji(title)
        : { emoji: undefined, text: title },
    [view, title],
  );

  const theme: ListTheme | undefined =
    view.type === "smart" ? smartTheme(db, view.id) : list?.theme;

  // 切换视图时重置快速添加默认属性
  useEffect(() => {
    setQuickMyDay(view.type === "smart" && view.id === "myday");
    setQuickImportant(view.type === "smart" && view.id === "important");
    setQuickDueDate(
      view.type === "smart" && view.id === "planned" ? todayISO() : undefined,
    );
    setQuickDueTime(undefined);
    setQuickReminderAt(undefined);
    setQuickRecurrence(undefined);
  }, [view]);

  // 解析 PC 端同步过来的自定义图片壁纸
  useEffect(() => {
    let active = true;
    if (!theme?.image) {
      setCustomImageUri(undefined);
      return;
    }
    void resolveThemeBackgroundWith(
      theme,
      ensureAttachment,
      (relPath) => mobileAdapter.attachmentRead(relPath),
    ).then((uri) => {
      if (active) setCustomImageUri(uri);
    });
    return () => {
      active = false;
    };
  }, [theme, ensureAttachment]);

  const wallpaperSource: ImageSourcePropType | undefined = useMemo(() => {
    if (theme?.preset && PRESET_BACKGROUNDS[theme.preset]) {
      return PRESET_BACKGROUNDS[theme.preset];
    }
    if (customImageUri) {
      return { uri: customImageUri };
    }
    return undefined;
  }, [theme?.preset, customImageUri]);

  const visual = useMemo(() => {
    if (wallpaperSource) {
      return {
        colors: ["#1e293b", "#0f172a"] as [string, string],
        light: false,
        darkFlat: false,
        accent: palette.dark
          ? (themeAccent(theme)?.darkBase ?? "#94a1ac")
          : (themeAccent(theme)?.base ?? "#687681"),
      };
    }
    if (palette.dark) {
      const darkBase =
        themeAccent(theme)?.darkBase ??
        (view.type === "smart"
          ? SMART_DEFAULT_GRADIENTS[view.id].darkAccent
          : "#788cde");
      return {
        colors: ["#000000", "#000000"] as [string, string],
        light: false,
        darkFlat: true,
        accent: darkBase,
      };
    }
    const stops = parseGradientStops(theme?.color);
    if (stops) {
      const matched = THEME_COLORS.find((c) => c.value === theme?.color);
      return {
        colors: stops,
        light: Boolean(matched?.light),
        darkFlat: false,
        accent: themeAccent(theme)?.base ?? palette.accent,
      };
    }
    if (view.type === "smart") {
      return { ...SMART_DEFAULT_GRADIENTS[view.id], darkFlat: false };
    }
    return {
      colors: ["#5b78c7", "#4c69b8"] as [string, string],
      light: false,
      darkFlat: false,
      accent: "#2564cf",
    };
  }, [wallpaperSource, palette.dark, palette.accent, theme, view]);

  const headerFg =
    visual.light || visual.darkFlat ? visual.accent : "#ffffff";
  const pillBg = visual.darkFlat
    ? "#1c1c1e"
    : visual.light
      ? "rgba(0,0,0,0.08)"
      : "rgba(0,0,0,0.28)";
  const addBarBg = visual.darkFlat
    ? "#1c1c1e"
    : visual.light
      ? "rgba(0,0,0,0.08)"
      : "rgba(0,0,0,0.34)";

  const listNames = useMemo(
    () =>
      new Map(
        activeLists(db).map((l) => [l.id, displayListName(l, locale)]),
      ),
    [db, locale],
  );
  const groups = useMemo(() => activeGroups(db), [db]);
  const sort = db.settings.sortBy?.[vKey] ?? "manual";
  const tasks = useMemo(
    () => sortTasks(tasksForView(db, view), sort),
    [db, view, sort],
  );
  const sections = useMemo(
    () => sectionsForView(db, view, tasks, locale),
    [db, view, tasks, locale],
  );
  const collapsed = useMemo(
    () =>
      new Set(
        db.settings.collapsedSections?.[vKey] ?? defaultCollapsedSections(vKey),
      ),
    [db.settings.collapsedSections, vKey],
  );

  const completedInList = useMemo(
    () => completedTasksForView(db, view),
    [db, view],
  );

  useEffect(() => {
    quickOpenRef.current = quickOpen;
  }, [quickOpen]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
      suppressAutoCloseRef.current = false;
      if (suppressTimerRef.current) {
        clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      // 非选择器切换导致的键盘收起（如点空白处、滑动列表、系统收起键盘）自动退出添加态
      if (
        quickOpenRef.current &&
        !suppressAutoCloseRef.current &&
        !anyQuickPickerOpenRef.current
      ) {
        setQuickOpen(false);
      }
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      if (suppressTimerRef.current) {
        clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
    };
  }, []);

  const openQuickPicker = (openFn: () => void) => {
    suppressAutoCloseRef.current = true;
    anyQuickPickerOpenRef.current = true;
    if (suppressTimerRef.current) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
    Keyboard.dismiss();
    openFn();
  };

  const closeQuickPickerAndRefocus = (closeFn: () => void) => {
    anyQuickPickerOpenRef.current = false;
    closeFn();
    if (!quickOpenRef.current) return;
    suppressAutoCloseRef.current = true;
    if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = setTimeout(() => {
      suppressAutoCloseRef.current = false;
      suppressTimerRef.current = null;
    }, 500);
    requestAnimationFrame(() => {
      if (quickOpenRef.current) {
        quickInputRef.current?.focus();
      }
    });
  };

  const closeQuickAdd = () => {
    suppressAutoCloseRef.current = false;
    anyQuickPickerOpenRef.current = false;
    if (suppressTimerRef.current) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
    Keyboard.dismiss();
    setQuickOpen(false);
  };

  const openQuickAdd = () => {
    setQuickOpen(true);
  };

  const handleQuickAdd = () => {
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    const targetListId = view.type === "list" ? view.id : DEFAULT_LIST_ID;
    const effectiveDueDate =
      quickDueDate ?? (quickRecurrence ? todayISO() : undefined);
    const createdId = addTask({
      listId: targetListId,
      title: trimmed,
      myDay: quickMyDay,
      importance: quickImportant ? "high" : "normal",
      dueDate: effectiveDueDate,
    });
    if (createdId && (quickDueTime || quickReminderAt || quickRecurrence)) {
      updateTask(createdId, {
        dueTime: quickDueTime,
        reminderAt: quickReminderAt,
        recurrence: quickRecurrence,
      });
    }
    setQuickTitle("");
    setQuickDueTime(undefined);
    setQuickReminderAt(undefined);
    setQuickRecurrence(undefined);
    if (!(view.type === "smart" && view.id === "planned")) {
      setQuickDueDate(undefined);
    }
  };

  const handleDelete = (task: Task) => {
    if (!db.settings.confirmBeforeDelete) {
      deleteTask(task.id);
      return;
    }
    Alert.alert(
      t("task.deleteConfirmTitle"),
      t("task.deleteConfirmMessage", { title: task.title }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: () => deleteTask(task.id),
        },
      ],
    );
  };

  const handleSelectTheme = (nextTheme: ListTheme | undefined) => {
    if (view.type === "list") {
      setListTheme(view.id, nextTheme);
    } else {
      setShared(smartThemeKey(view.id), nextTheme ?? null);
    }
  };

  const renderTask = (task: Task) => (
    <SwipeableTaskCard
      key={task.id}
      task={task}
      accentColor={visual.accent}
      listName={listNames.get(task.listId)}
      showListName={view.type === "smart" && view.id !== "all"}
      showMyDay={!(view.type === "smart" && view.id === "myday")}
      includeDueToday={db.settings.showDueTodayInMyDay ?? true}
      onPress={() => {
        if (quickOpenRef.current) closeQuickAdd();
        router.push({
          pathname: "/task/[id]",
          params: { id: task.id, from: title },
        });
      }}
      onToggleComplete={() => toggleComplete(task.id)}
      onToggleStar={() => toggleImportance(task.id)}
      onToggleMyDay={() => {
        const today = todayISO();
        setMyDay(task.id, task.myDay === today ? null : today);
      }}
      onMoveToList={() => setMoveTarget(task)}
      onDelete={() => handleDelete(task)}
    />
  );

  const visibleSections = useMemo(() => {
    if (sections.length === 0) return null;
    if (
      view.type === "smart" &&
      view.id === "planned" &&
      plannedFilter !== "all"
    ) {
      return sections.filter((s) => s.key === plannedFilter);
    }
    return sections;
  }, [sections, view, plannedFilter]);

  const canReorderFlat =
    view.type === "list" ||
    (view.type === "smart" && (view.id === "myday" || view.id === "important"));
  const canReorderSection = view.type === "smart" && view.id === "all";

  const handleReorderFlat = (nextIds: string[]) => {
    if (sort !== "manual") {
      setSort(vKey, "manual");
    }
    if (view.type === "list") {
      reorderTasks(view.id, nextIds);
    } else {
      reorderTaskIds(nextIds);
    }
  };

  const handleReorderSection = (sectionKey: string, nextIds: string[]) => {
    if (sort !== "manual") {
      setSort(vKey, "manual");
    }
    const listId = sectionKey.startsWith("list:")
      ? sectionKey.slice(5)
      : sectionKey;
    reorderTasks(listId, nextIds);
  };

  const content = (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      {/* 顶部导航 */}
      <View style={[styles.headerBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <ChevronLeft size={24} color={headerFg} />
          <Text style={[styles.backText, { color: headerFg }]}>
            {t("list.backToLists")}
          </Text>
        </Pressable>

        {quickOpen ? (
          <Pressable onPress={closeQuickAdd} hitSlop={10}>
            <Text style={[styles.doneBtnText, { color: headerFg }]}>
              {t("common.done")}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={10}
            accessibilityLabel={t("list.options")}
          >
            <MoreHorizontal size={22} color={headerFg} />
          </Pressable>
        )}
      </View>

      <View style={styles.titleArea}>
        <View style={styles.titleRow}>
          {titleSplit.emoji ? (
            <Text style={styles.titleEmoji}>{titleSplit.emoji}</Text>
          ) : null}
          <Text
            numberOfLines={1}
            style={[styles.title, { color: headerFg }]}
          >
            {titleSplit.text || title}
          </Text>
        </View>
        {view.type === "smart" && view.id === "planned" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {PLANNED_FILTERS.map((f) => {
              const active = plannedFilter === f.key;
              return (
                <Pressable
                  key={f.key}
                  style={[
                    styles.filterPill,
                    { backgroundColor: active ? visual.accent : pillBg },
                  ]}
                  onPress={() => setPlannedFilter(f.key)}
                >
                  {f.key === "all" ? (
                    <SlidersHorizontal
                      size={13}
                      color={active ? "#ffffff" : headerFg}
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.filterText,
                      { color: active ? "#ffffff" : headerFg },
                    ]}
                  >
                    {t(f.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {/* 任务滚动区 */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { flexGrow: 1 }]}
        scrollEnabled={!isDraggingTask}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        refreshControl={
          <RefreshControl
            refreshing={sync.running}
            onRefresh={() => void syncNow()}
            tintColor={headerFg}
          />
        }
      >
        {quickOpen ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeQuickAdd}
            accessibilityLabel={t("task.dismissQuickAddAria")}
          />
        ) : null}
        {visibleSections
          ? visibleSections.map((section) => {
              const isCollapsed = collapsed.has(section.key);
              return (
                <View key={section.key} style={styles.sectionBlock}>
                  <Pressable
                    style={[styles.sectionPill, { backgroundColor: pillBg }]}
                    onPress={() => toggleSection(vKey, section.key)}
                  >
                    {isCollapsed ? (
                      <ChevronRight size={15} color={headerFg} />
                    ) : (
                      <ChevronDown size={15} color={headerFg} />
                    )}
                    <Text style={[styles.sectionTitle, { color: headerFg }]}>
                      {section.title}
                    </Text>
                    <Text style={[styles.sectionCount, { color: headerFg }]}>
                      {section.tasks.length}
                    </Text>
                  </Pressable>
                  {!isCollapsed ? (
                    <DraggableTaskList
                      tasks={section.tasks}
                      enabled={canReorderSection}
                      accentColor={visual.accent}
                      renderCard={renderTask}
                      onDragStateChange={setIsDraggingTask}
                      onReorder={(nextIds) =>
                        handleReorderSection(section.key, nextIds)
                      }
                    />
                  ) : null}
                </View>
              );
            })
          : (
            <DraggableTaskList
              tasks={tasks}
              enabled={canReorderFlat}
              accentColor={visual.accent}
              renderCard={renderTask}
              onDragStateChange={setIsDraggingTask}
              onReorder={handleReorderFlat}
            />
          )}

        {completedInList.length > 0 ? (
          <View style={styles.sectionBlock}>
            <Pressable
              style={[styles.sectionPill, { backgroundColor: pillBg }]}
              onPress={() => toggleSection(vKey, "completed")}
            >
              {collapsed.has("completed") ? (
                <ChevronRight size={15} color={headerFg} />
              ) : (
                <ChevronDown size={15} color={headerFg} />
              )}
              <Text style={[styles.sectionTitle, { color: headerFg }]}>
                {t("section.completed")}
              </Text>
              <Text style={[styles.sectionCount, { color: headerFg }]}>
                {completedInList.length}
              </Text>
            </Pressable>
            {!collapsed.has("completed")
              ? completedInList.map(renderTask)
              : null}
          </View>
        ) : null}
      </ScrollView>

      {/* 固定底部快速添加条 / 键盘上方展开输入面板（已完成视图除外） */}
      {!(view.type === "smart" && view.id === "completed") ? (
        quickOpen ? (
          <View
            style={[
              styles.composerSheet,
              {
                backgroundColor: palette.card,
                borderTopColor: palette.border,
                paddingBottom: keyboardVisible
                  ? 20
                  : Math.max(insets.bottom, 18),
              },
            ]}
          >
            <View style={styles.composerInputRow}>
              <View
                style={[
                  styles.emptyCircle,
                  { borderColor: palette.textMuted },
                ]}
              />
              <TextInput
                ref={quickInputRef}
                autoFocus
                value={quickTitle}
                onChangeText={setQuickTitle}
                placeholder={t("task.addPlaceholder")}
                placeholderTextColor={palette.textMuted}
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={handleQuickAdd}
                style={[styles.composerInput, { color: palette.text }]}
              />
              {quickTitle.trim() ? (
                <Pressable
                  style={[styles.sendBtn, { backgroundColor: visual.accent }]}
                  onPress={handleQuickAdd}
                  accessibilityLabel={t("task.submit")}
                >
                  <ArrowUp size={18} color="#ffffff" strokeWidth={2.5} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="always"
              contentContainerStyle={styles.composerToolRow}
            >
              <Pressable
                style={[
                  styles.toolBtn,
                  quickMyDay && {
                    backgroundColor: palette.bgGrouped,
                    paddingHorizontal: 10,
                  },
                ]}
                onPress={() => setQuickMyDay((v) => !v)}
                accessibilityLabel={t("task.addToMyDay")}
              >
                <Sun
                  size={23}
                  color={quickMyDay ? visual.accent : palette.textSecondary}
                />
                {quickMyDay ? (
                  <Text
                    style={[styles.toolChipText, { color: visual.accent }]}
                  >
                    {t("view.myday")}
                  </Text>
                ) : null}
              </Pressable>

              <Pressable
                style={[
                  styles.toolBtn,
                  Boolean(quickReminderAt) && {
                    backgroundColor: palette.bgGrouped,
                    paddingHorizontal: 10,
                  },
                ]}
                onPress={() =>
                  openQuickPicker(() => setQuickReminderPickerOpen(true))
                }
                accessibilityLabel={t("task.setReminderAria")}
              >
                <Bell
                  size={22}
                  color={
                    quickReminderAt ? visual.accent : palette.textSecondary
                  }
                />
                {quickReminderAt ? (
                  <>
                    <Text
                      style={[styles.toolChipText, { color: visual.accent }]}
                    >
                      {formatTimestamp(quickReminderAt)}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        setQuickReminderAt(undefined);
                      }}
                      hitSlop={6}
                    >
                      <X size={13} color={palette.textMuted} />
                    </Pressable>
                  </>
                ) : null}
              </Pressable>

              <Pressable
                style={[
                  styles.toolBtn,
                  Boolean(quickDueDate) && {
                    backgroundColor: palette.bgGrouped,
                    paddingHorizontal: 10,
                  },
                ]}
                onPress={() =>
                  openQuickPicker(() => setQuickDuePickerOpen(true))
                }
                accessibilityLabel={t("task.setDueDateAria")}
              >
                <Calendar
                  size={22}
                  color={quickDueDate ? visual.accent : palette.textSecondary}
                />
                {quickDueDate ? (
                  <>
                    <Text
                      style={[styles.toolChipText, { color: visual.accent }]}
                    >
                      {dueDateLabel(quickDueDate, locale)}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        setQuickDueDate(undefined);
                        setQuickDueTime(undefined);
                      }}
                      hitSlop={6}
                    >
                      <X size={13} color={palette.textMuted} />
                    </Pressable>
                  </>
                ) : null}
              </Pressable>

              <Pressable
                style={[
                  styles.toolBtn,
                  Boolean(quickRecurrence) && {
                    backgroundColor: palette.bgGrouped,
                    paddingHorizontal: 10,
                  },
                ]}
                onPress={() =>
                  openQuickPicker(() => setQuickRepeatPickerOpen(true))
                }
                accessibilityLabel={t("task.setRepeatAria")}
              >
                <Repeat
                  size={22}
                  color={
                    quickRecurrence ? visual.accent : palette.textSecondary
                  }
                />
                {quickRecurrence ? (
                  <>
                    <Text
                      style={[styles.toolChipText, { color: visual.accent }]}
                    >
                      {describeRecurrence(quickRecurrence, locale)}
                    </Text>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        setQuickRecurrence(undefined);
                      }}
                      hitSlop={6}
                    >
                      <X size={13} color={palette.textMuted} />
                    </Pressable>
                  </>
                ) : null}
              </Pressable>

              <Pressable
                style={[
                  styles.toolBtn,
                  quickImportant && {
                    backgroundColor: palette.bgGrouped,
                    paddingHorizontal: 10,
                  },
                ]}
                onPress={() => setQuickImportant((v) => !v)}
                accessibilityLabel={t("task.markImportant")}
              >
                <Star
                  size={22}
                  color={quickImportant ? visual.accent : palette.textSecondary}
                  fill={quickImportant ? visual.accent : "transparent"}
                />
                {quickImportant ? (
                  <Text
                    style={[styles.toolChipText, { color: visual.accent }]}
                  >
                    {t("view.important")}
                  </Text>
                ) : null}
              </Pressable>
            </ScrollView>
          </View>
        ) : (
          <View
            style={[
              styles.addBarWrap,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <Pressable
              style={[styles.addBar, { backgroundColor: addBarBg }]}
              onPress={openQuickAdd}
            >
              <Plus size={22} color={headerFg} />
              <Text style={[styles.addBarPlaceholder, { color: headerFg }]}>
                {t("task.addPlaceholder")}
              </Text>
            </Pressable>
          </View>
        )
      ) : null}

      </KeyboardAvoidingView>

      <MoveToListSheet task={moveTarget} onClose={() => setMoveTarget(null)} />
      <ViewMenuSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={title}
        isCustomList={view.type === "list"}
        listId={view.type === "list" ? view.id : undefined}
        currentSort={sort}
        currentTheme={theme}
        groups={groups}
        currentGroupId={list?.groupId}
        confirmBeforeDelete={db.settings.confirmBeforeDelete}
        onSelectSort={(nextSort) => setSort(vKey, nextSort)}
        onSelectTheme={handleSelectTheme}
        onRenameList={(name) => {
          if (view.type === "list") renameList(view.id, name);
        }}
        onMoveToGroup={(groupId) => {
          if (view.type !== "list") return;
          const customLists = activeLists(db).filter(
            (l) => l.id !== DEFAULT_LIST_ID,
          );
          const currentSections = listSections(customLists, groups);
          const overId = `group:${groupId ?? UNGROUPED_SECTION_KEY}`;
          const next = moveList(currentSections, view.id, overId);
          if (!next) return;
          reorganizeLists(
            next.flatMap((s) =>
              s.ids.map((itemId) => ({ id: itemId, groupId: s.groupId })),
            ),
          );
        }}
        onDeleteList={() => {
          if (view.type === "list") {
            deleteList(view.id);
            router.back();
          }
        }}
      />
      <DatePickerSheet
        visible={quickDuePickerOpen}
        value={quickDueDate}
        timeValue={quickDueTime}
        weekStartsOn={db.settings.weekStartsOn}
        onClose={() =>
          closeQuickPickerAndRefocus(() => setQuickDuePickerOpen(false))
        }
        onConfirm={(d, t) => {
          setQuickDueDate(d);
          setQuickDueTime(t);
        }}
      />
      <ReminderPickerSheet
        visible={quickReminderPickerOpen}
        value={quickReminderAt}
        weekStartsOn={db.settings.weekStartsOn}
        onClose={() =>
          closeQuickPickerAndRefocus(() => setQuickReminderPickerOpen(false))
        }
        onConfirm={(ts) => {
          setQuickReminderAt(ts);
          if (ts && db.settings.reminderEnabled) {
            void ensureNotificationPermissionWithAlert(t).then((st) => {
              if (st === "granted") {
                void syncNotificationsAndBadgeNow(useMobileStore.getState().db);
              }
            });
          }
        }}
      />
      <RepeatPickerSheet
        visible={quickRepeatPickerOpen}
        value={quickRecurrence}
        onClose={() =>
          closeQuickPickerAndRefocus(() => setQuickRepeatPickerOpen(false))
        }
        onConfirm={(rule) => setQuickRecurrence(rule)}
      />
    </View>
  );

  if (wallpaperSource) {
    const lightArtwork = Boolean(
      theme?.preset && presetTone(theme.preset) === "light",
    );
    return (
      <ImageBackground
        source={wallpaperSource}
        resizeMode="cover"
        style={styles.gradient}
      >
        <View
          style={[
            styles.scrim,
            {
              backgroundColor: palette.dark
                ? lightArtwork
                  ? "rgba(12, 14, 18, 0.62)"
                  : "rgba(12, 14, 18, 0.56)"
                : lightArtwork
                  ? "rgba(12, 16, 24, 0.42)"
                  : "rgba(12, 16, 24, 0.24)",
            },
          ]}
        >
          {content}
        </View>
      </ImageBackground>
    );
  }

  return (
    <LinearGradient colors={visual.colors} style={styles.gradient}>
      {content}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  scrim: { flex: 1 },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 6,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  backText: {
    fontSize: 17,
    fontWeight: "500",
  },
  doneBtnText: {
    fontSize: 16.5,
    fontWeight: "600",
    paddingHorizontal: 6,
  },
  titleArea: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  titleEmoji: {
    fontSize: 28,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    flexShrink: 1,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  filterText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 10,
    paddingBottom: 24,
  },
  sectionBlock: {
    marginTop: 6,
    marginBottom: 8,
  },
  sectionPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 8,
    marginLeft: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  sectionCount: {
    fontSize: 13,
    opacity: 0.85,
  },
  addBarWrap: {
    paddingHorizontal: 10,
    paddingTop: 6,
  },
  addBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  addBarPlaceholder: {
    fontSize: 16,
    fontWeight: "500",
  },
  composerSheet: {
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    paddingBottom: 20,
    paddingHorizontal: 16,
    gap: 14,
  },
  composerInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  emptyCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  composerInput: {
    flex: 1,
    fontSize: 17,
    paddingVertical: 4,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  composerToolRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingTop: 2,
    paddingBottom: 4,
  },
  toolBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 38,
    paddingHorizontal: 6,
    borderRadius: 9,
  },
  toolChipText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
