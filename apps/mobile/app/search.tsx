import { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Search, X } from "lucide-react-native";
import {
  activeLists,
  activeTasks,
  searchTasks,
  todayISO,
  type Task,
} from "@macrohard-todo/core";
import { DatePickerSheet } from "../src/components/DatePickerSheet";
import { MoveToListSheet } from "../src/components/MoveToListSheet";
import { SwipeableTaskCard } from "../src/components/SwipeableTaskCard";
import { TaskActionSheet } from "../src/components/TaskActionSheet";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const db = useMobileStore((s) => s.db);
  const toggleComplete = useMobileStore((s) => s.toggleComplete);
  const toggleImportance = useMobileStore((s) => s.toggleImportance);
  const setMyDay = useMobileStore((s) => s.setMyDay);
  const updateTask = useMobileStore((s) => s.updateTask);
  const duplicateTask = useMobileStore((s) => s.duplicateTask);
  const deleteTask = useMobileStore((s) => s.deleteTask);

  const [query, setQuery] = useState("");
  const [moveTarget, setMoveTarget] = useState<Task | null>(null);
  const [menuTask, setMenuTask] = useState<Task | null>(null);
  const [dueEditTask, setDueEditTask] = useState<Task | null>(null);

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

  const listNames = useMemo(
    () => new Map(activeLists(db).map((l) => [l.id, l.name])),
    [db],
  );
  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchTasks(activeTasks(db), query);
  }, [db, query]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.bgGrouped, paddingTop: insets.top },
      ]}
    >
      <View
        style={[
          styles.searchBar,
          { backgroundColor: palette.card, borderBottomColor: palette.border },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <ChevronLeft size={24} color={palette.accent} />
        </Pressable>
        <View style={[styles.inputBox, { backgroundColor: palette.bgGrouped }]}>
          <Search size={17} color={palette.textMuted} />
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="搜索任务、步骤、备注、标签…"
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { color: palette.text }]}
          />
          {query ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <X size={16} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {query.trim() && results.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textSecondary }]}>
            未找到匹配的任务
          </Text>
        ) : null}
        {results.map((task) => (
          <SwipeableTaskCard
            key={task.id}
            task={task}
            accentColor={palette.accent}
            listName={listNames.get(task.listId)}
            showListName
            showMyDay
            includeDueToday={db.settings.showDueTodayInMyDay ?? true}
            onPress={() =>
              router.push({
                pathname: "/task/[id]",
                params: { id: task.id, from: "搜索" },
              })
            }
            onLongPress={() => setMenuTask(task)}
            onToggleComplete={() => toggleComplete(task.id)}
            onToggleStar={() => toggleImportance(task.id)}
            onToggleMyDay={() => {
              const today = todayISO();
              setMyDay(task.id, task.myDay === today ? null : today);
            }}
            onMoveToList={() => setMoveTarget(task)}
            onDelete={() => handleDelete(task)}
          />
        ))}
      </ScrollView>

      <MoveToListSheet task={moveTarget} onClose={() => setMoveTarget(null)} />
      <TaskActionSheet
        task={menuTask}
        listName={menuTask ? listNames.get(menuTask.listId) : undefined}
        onClose={() => setMenuTask(null)}
        onToggleMyDay={(t) => {
          const today = todayISO();
          setMyDay(t.id, t.myDay === today ? null : today);
        }}
        onToggleStar={(t) => toggleImportance(t.id)}
        onToggleComplete={(t) => toggleComplete(t.id)}
        onSetDueDate={(t, dueDate) => updateTask(t.id, { dueDate })}
        onPickDueDate={(t) => setDueEditTask(t)}
        onMoveToList={(t) => setMoveTarget(t)}
        onDuplicate={(t) => duplicateTask(t.id)}
        onDelete={handleDelete}
      />
      <DatePickerSheet
        visible={Boolean(dueEditTask)}
        value={dueEditTask?.dueDate}
        timeValue={dueEditTask?.dueTime}
        weekStartsOn={db.settings.weekStartsOn}
        onClose={() => setDueEditTask(null)}
        onConfirm={(dueDate, dueTime) => {
          if (dueEditTask) updateTask(dueEditTask.id, { dueDate, dueTime });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    padding: 0,
  },
  list: {
    padding: 10,
  },
  empty: {
    textAlign: "center",
    marginTop: 48,
    fontSize: 15,
  },
});
