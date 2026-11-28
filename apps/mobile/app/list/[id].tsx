import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
} from "lucide-react-native";
import {
  DEFAULT_LIST_ID,
  THEME_COLORS,
  activeLists,
  completedTasksForView,
  defaultCollapsedSections,
  listById,
  parseGradientStops,
  sectionsForView,
  smartTheme,
  sortTasks,
  tasksForView,
  themeAccent,
  todayISO,
  viewKey,
  type ListTheme,
  type PlannedBucketKey,
  type SmartViewId,
  type Task,
  type View as TodoView,
} from "@macrohard-todo/core";
import { MoveToListSheet } from "../../src/components/MoveToListSheet";
import { SwipeableTaskCard } from "../../src/components/SwipeableTaskCard";
import { useMobileStore } from "../../src/store/useMobileStore";
import { usePalette } from "../../src/theme/colors";

const SMART_TITLES: Record<SmartViewId, string> = {
  myday: "我的一天",
  important: "重要",
  planned: "计划内",
  all: "全部",
  completed: "已完成",
};

const SMART_DEFAULT_GRADIENTS: Record<
  SmartViewId,
  { colors: [string, string, ...string[]]; light: boolean; accent: string }
> = {
  myday: { colors: ["#3c66b8", "#5a80cc", "#7296db"], light: false, accent: "#2564cf" },
  important: { colors: ["#f5e2e9", "#f0d6e0", "#e6c8d4"], light: true, accent: "#b3446c" },
  planned: { colors: ["#e0f5ee", "#d6f0e6", "#c8e6da"], light: true, accent: "#11695b" },
  all: { colors: ["#dc7f9b", "#d16a8a", "#c05677"], light: false, accent: "#b8486c" },
  completed: { colors: ["#8797a5", "#7a8a99", "#6c7c8a"], light: false, accent: "#566573" },
};

const PLANNED_FILTERS: { key: "all" | PlannedBucketKey; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "overdue", label: "逾期" },
  { key: "today", label: "今天" },
  { key: "tomorrow", label: "明天" },
  { key: "next5", label: "接下来 5 天" },
  { key: "later", label: "稍后" },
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
  const db = useMobileStore((s) => s.db);
  const sync = useMobileStore((s) => s.sync);
  const syncNow = useMobileStore((s) => s.syncNow);
  const addTask = useMobileStore((s) => s.addTask);
  const toggleComplete = useMobileStore((s) => s.toggleComplete);
  const toggleImportance = useMobileStore((s) => s.toggleImportance);
  const setMyDay = useMobileStore((s) => s.setMyDay);
  const deleteTask = useMobileStore((s) => s.deleteTask);
  const toggleSection = useMobileStore((s) => s.toggleSection);

  const [quickTitle, setQuickTitle] = useState("");
  const [plannedFilter, setPlannedFilter] = useState<"all" | PlannedBucketKey>("all");
  const [moveTarget, setMoveTarget] = useState<Task | null>(null);

  const view = useMemo(() => parseViewParam(String(id ?? "smart:myday")), [id]);
  const vKey = viewKey(view);
  const list = view.type === "list" ? listById(db, view.id) : undefined;
  const title = view.type === "smart" ? SMART_TITLES[view.id] : (list?.name ?? "列表");

  const theme: ListTheme | undefined =
    view.type === "smart" ? smartTheme(db, view.id) : list?.theme;

  const visual = useMemo(() => {
    if (palette.dark) {
      return {
        colors: ["#1a1a1d", "#1f1f22"] as [string, string],
        light: false,
        accent: themeAccent(theme)?.darkBase ?? palette.accent,
      };
    }
    const stops = parseGradientStops(theme?.color);
    if (stops) {
      const matched = THEME_COLORS.find((c) => c.value === theme?.color);
      return {
        colors: stops,
        light: Boolean(matched?.light),
        accent: themeAccent(theme)?.base ?? palette.accent,
      };
    }
    if (view.type === "smart") {
      return SMART_DEFAULT_GRADIENTS[view.id];
    }
    return {
      colors: ["#5b78c7", "#4c69b8"] as [string, string],
      light: false,
      accent: "#2564cf",
    };
  }, [palette.dark, palette.accent, theme, view]);

  const headerFg = visual.light ? visual.accent : "#ffffff";
  const pillBg = visual.light ? "rgba(0,0,0,0.08)" : "rgba(0,0,0,0.22)";
  const addBarBg = visual.light ? "rgba(0,0,0,0.07)" : "rgba(0,0,0,0.28)";

  const listNames = useMemo(
    () => new Map(activeLists(db).map((l) => [l.id, l.name])),
    [db],
  );
  const sort = db.settings.sortBy?.[vKey] ?? "manual";
  const tasks = useMemo(() => sortTasks(tasksForView(db, view), sort), [db, view, sort]);
  const sections = useMemo(() => sectionsForView(db, view, tasks), [db, view, tasks]);
  const collapsed = useMemo(
    () => new Set(db.settings.collapsedSections?.[vKey] ?? defaultCollapsedSections(vKey)),
    [db.settings.collapsedSections, vKey],
  );

  // 底部可折叠“已完成”区
  const completedInList = useMemo(
    () => completedTasksForView(db, view),
    [db, view],
  );

  const handleQuickAdd = () => {
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    const targetListId = view.type === "list" ? view.id : DEFAULT_LIST_ID;
    addTask({
      listId: targetListId,
      title: trimmed,
      myDay: view.type === "smart" && view.id === "myday",
      importance: view.type === "smart" && view.id === "important" ? "high" : "normal",
      dueDate: view.type === "smart" && view.id === "planned" ? todayISO() : undefined,
    });
    setQuickTitle("");
  };

  const handleDelete = (task: Task) => {
    if (!db.settings.confirmBeforeDelete) {
      deleteTask(task.id);
      return;
    }
    Alert.alert("删除任务", `将永久删除任务“${task.title}”？`, [
      { text: "取消", style: "cancel" },
      { text: "删除", style: "destructive", onPress: () => deleteTask(task.id) },
    ]);
  };

  const renderTask = (task: Task) => (
    <SwipeableTaskCard
      key={task.id}
      task={task}
      accentColor={visual.accent}
      listName={listNames.get(task.listId)}
      showListName={view.type === "smart" && view.id !== "all"}
      onPress={() =>
        router.push({
          pathname: "/task/[id]",
          params: { id: task.id, from: title },
        })
      }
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
    if (view.type === "smart" && view.id === "planned" && plannedFilter !== "all") {
      return sections.filter((s) => s.key === plannedFilter);
    }
    return sections;
  }, [sections, view, plannedFilter]);

  return (
    <LinearGradient colors={visual.colors} style={styles.gradient}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* 顶部导航 */}
        <View style={[styles.headerBar, { paddingTop: insets.top + 8 }]}>
          <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={10}>
            <ChevronLeft size={24} color={headerFg} />
            <Text style={[styles.backText, { color: headerFg }]}>列表</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/settings")}
            hitSlop={10}
            accessibilityLabel="更多选项"
          >
            <MoreHorizontal size={22} color={headerFg} />
          </Pressable>
        </View>

        <View style={styles.titleArea}>
          <Text style={[styles.title, { color: headerFg }]}>{title}</Text>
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
                      {f.label}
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
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={sync.running}
              onRefresh={() => void syncNow()}
              tintColor={headerFg}
            />
          }
        >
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
                    {!isCollapsed ? section.tasks.map(renderTask) : null}
                  </View>
                );
              })
            : tasks.map(renderTask)}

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
                  已完成 {completedInList.length}
                </Text>
              </Pressable>
              {!collapsed.has("completed") ? completedInList.map(renderTask) : null}
            </View>
          ) : null}
        </ScrollView>

        {/* 固定底部快速添加条（已完成视图除外） */}
        {!(view.type === "smart" && view.id === "completed") ? (
          <View
            style={[
              styles.addBarWrap,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <View style={[styles.addBar, { backgroundColor: addBarBg }]}>
              <Plus size={22} color={headerFg} />
              <TextInput
                value={quickTitle}
                onChangeText={setQuickTitle}
                placeholder="添加任务"
                placeholderTextColor={
                  visual.light ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.8)"
                }
                returnKeyType="done"
                onSubmitEditing={handleQuickAdd}
                style={[styles.addInput, { color: headerFg }]}
              />
            </View>
          </View>
        ) : null}

        <MoveToListSheet
          task={moveTarget}
          onClose={() => setMoveTarget(null)}
        />
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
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
  titleArea: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 10,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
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
    marginBottom: 10,
  },
  sectionPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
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
    paddingTop: 8,
  },
  addBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  addInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
});
