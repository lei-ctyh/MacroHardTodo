import { useMemo, useState } from "react";
import {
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
import { MoveToListSheet } from "../src/components/MoveToListSheet";
import { SwipeableTaskCard } from "../src/components/SwipeableTaskCard";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const db = useMobileStore((s) => s.db);
  const toggleComplete = useMobileStore((s) => s.toggleComplete);
  const toggleImportance = useMobileStore((s) => s.toggleImportance);
  const setMyDay = useMobileStore((s) => s.setMyDay);
  const deleteTask = useMobileStore((s) => s.deleteTask);

  const [query, setQuery] = useState("");
  const [moveTarget, setMoveTarget] = useState<Task | null>(null);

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
            onPress={() =>
              router.push({
                pathname: "/task/[id]",
                params: { id: task.id, from: "搜索" },
              })
            }
            onToggleComplete={() => toggleComplete(task.id)}
            onToggleStar={() => toggleImportance(task.id)}
            onToggleMyDay={() => {
              const today = todayISO();
              setMyDay(task.id, task.myDay === today ? null : today);
            }}
            onMoveToList={() => setMoveTarget(task)}
            onDelete={() => deleteTask(task.id)}
          />
        ))}
      </ScrollView>

      <MoveToListSheet task={moveTarget} onClose={() => setMoveTarget(null)} />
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
