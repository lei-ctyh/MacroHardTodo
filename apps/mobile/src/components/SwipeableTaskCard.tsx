import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import {
  Bell,
  Calendar,
  Check,
  FileText,
  FolderInput,
  Repeat,
  Star,
  Sun,
  Trash2,
} from "lucide-react-native";
import {
  dueDateLabel,
  isOverdue,
  todayISO,
  type Task,
} from "@macrohard-todo/core";
import { usePalette } from "../theme/colors";

interface SwipeableTaskCardProps {
  task: Task;
  accentColor: string;
  listName?: string;
  showListName?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onToggleComplete: () => void;
  onToggleStar: () => void;
  onToggleMyDay: () => void;
  onMoveToList: () => void;
  onDelete: () => void;
}

export function SwipeableTaskCard({
  task,
  accentColor,
  listName,
  showListName,
  onPress,
  onLongPress,
  onToggleComplete,
  onToggleStar,
  onToggleMyDay,
  onMoveToList,
  onDelete,
}: SwipeableTaskCardProps) {
  const palette = usePalette();
  const swipeRef = useRef<SwipeableMethods | null>(null);
  const activeSteps = task.steps.filter((s) => !s.deletedAt);
  const doneSteps = activeSteps.filter((s) => s.completed).length;
  const dueText = dueDateLabel(task.dueDate);
  const overdue = !task.completed && isOverdue(task.dueDate, task.dueTime);
  const inMyDay = task.myDay === todayISO();

  const closeAnd = (fn: () => void) => () => {
    swipeRef.current?.close();
    fn();
  };

  return (
    <View style={styles.wrapper}>
      <ReanimatedSwipeable
        ref={swipeRef}
        overshootLeft={false}
        overshootRight={false}
        friction={2}
        leftThreshold={40}
        rightThreshold={40}
        renderLeftActions={() => (
          <View style={styles.leftActions}>
            <Pressable
              style={[
                styles.actionBox,
                { backgroundColor: palette.swipeMyDay },
              ]}
              onPress={closeAnd(onToggleMyDay)}
              accessibilityLabel={inMyDay ? "移出我的一天" : "添加到我的一天"}
            >
              <Sun size={22} color="#ffffff" />
            </Pressable>
            <Pressable
              style={[
                styles.actionBox,
                { backgroundColor: palette.swipeMove },
              ]}
              onPress={closeAnd(onMoveToList)}
              accessibilityLabel="移动到其他清单"
            >
              <FolderInput size={22} color="#ffffff" />
            </Pressable>
          </View>
        )}
        renderRightActions={() => (
          <Pressable
            style={[
              styles.actionBox,
              styles.rightAction,
              { backgroundColor: palette.swipeDelete },
            ]}
            onPress={closeAnd(onDelete)}
            accessibilityLabel="删除任务"
          >
            <Trash2 size={22} color="#ffffff" />
          </Pressable>
        )}
      >
        <Pressable
          style={[styles.card, { backgroundColor: palette.card }]}
          onPress={onPress}
          onLongPress={
            onLongPress
              ? () => {
                  void Haptics.impactAsync(
                    Haptics.ImpactFeedbackStyle.Medium,
                  ).catch(() => {});
                  onLongPress();
                }
              : undefined
          }
          delayLongPress={320}
        >
          <Pressable
            style={[
              styles.checkCircle,
              {
                borderColor: task.completed ? accentColor : palette.textMuted,
                backgroundColor: task.completed ? accentColor : "transparent",
              },
            ]}
            onPress={onToggleComplete}
            hitSlop={10}
            accessibilityLabel={task.completed ? "取消完成" : "标记完成"}
          >
            {task.completed ? <Check size={14} color="#ffffff" strokeWidth={3} /> : null}
          </Pressable>

          <View style={styles.body}>
            <Text
              numberOfLines={2}
              style={[
                styles.title,
                { color: task.completed ? palette.textMuted : palette.text },
                task.completed && styles.titleDone,
              ]}
            >
              {task.title}
            </Text>

            {(showListName && listName) ||
            activeSteps.length > 0 ||
            dueText ||
            task.reminderAt ||
            task.notes ? (
              <View style={styles.metaRow}>
                {showListName && listName ? (
                  <Text style={[styles.metaText, { color: palette.textSecondary }]}>
                    {listName}
                  </Text>
                ) : null}

                {activeSteps.length > 0 ? (
                  <Text style={[styles.metaText, { color: palette.textSecondary }]}>
                    {doneSteps === activeSteps.length ? "✓ " : ""}
                    {doneSteps}/{activeSteps.length}
                  </Text>
                ) : null}

                {dueText ? (
                  <View style={styles.metaChip}>
                    <Calendar
                      size={12}
                      color={overdue ? palette.danger : palette.textSecondary}
                    />
                    <Text
                      style={[
                        styles.metaText,
                        { color: overdue ? palette.danger : palette.textSecondary },
                      ]}
                    >
                      {dueText}
                    </Text>
                    {task.recurrence ? (
                      <Repeat
                        size={11}
                        color={overdue ? palette.danger : palette.textSecondary}
                      />
                    ) : null}
                  </View>
                ) : null}

                {task.reminderAt ? (
                  <Bell size={12} color={palette.textSecondary} />
                ) : null}

                {task.notes?.trim() ? (
                  <FileText size={12} color={palette.textSecondary} />
                ) : null}
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={onToggleStar}
            hitSlop={10}
            accessibilityLabel="切换重要"
          >
            <Star
              size={20}
              color={task.importance === "high" ? accentColor : palette.textMuted}
              fill={task.importance === "high" ? accentColor : "transparent"}
            />
          </Pressable>
        </Pressable>
      </ReanimatedSwipeable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 4,
    borderRadius: 10,
    overflow: "hidden",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
  },
  titleDone: {
    textDecorationLine: "line-through",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12.5,
  },
  leftActions: {
    flexDirection: "row",
  },
  actionBox: {
    width: 68,
    alignItems: "center",
    justifyContent: "center",
  },
  rightAction: {
    width: 72,
  },
});
