import { Fragment, useRef, type ReactNode } from "react";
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
  const pastDue = isOverdue(task.dueDate, task.dueTime);
  const overdue = !task.completed && pastDue;
  const recurringOverdue = overdue && Boolean(task.recurrence);
  const inMyDay = task.myDay === todayISO();

  const closeAnd = (fn: () => void) => () => {
    swipeRef.current?.close();
    fn();
  };

  const metaItems: { key: string; node: ReactNode }[] = [];

  if (showListName && listName) {
    metaItems.push({
      key: "list",
      node: (
        <Text style={[styles.metaText, { color: palette.textSecondary }]}>
          {listName}
        </Text>
      ),
    });
  }

  if (activeSteps.length > 0) {
    metaItems.push({
      key: "steps",
      node: (
        <View style={styles.metaChip}>
          {doneSteps === activeSteps.length ? (
            <Check size={12} color={palette.textSecondary} strokeWidth={2.5} />
          ) : null}
          <Text style={[styles.metaText, { color: palette.textSecondary }]}>
            {doneSteps}/{activeSteps.length}
          </Text>
        </View>
      ),
    });
  }

  if (dueText) {
    const dueColor = pastDue ? palette.danger : palette.textSecondary;
    metaItems.push({
      key: "due",
      node: (
        <View style={styles.metaChip}>
          <Calendar size={12} color={dueColor} />
          <Text style={[styles.metaText, { color: dueColor }]}>{dueText}</Text>
          {task.recurrence ? <Repeat size={11.5} color={dueColor} /> : null}
        </View>
      ),
    });
  }

  if (task.reminderAt) {
    metaItems.push({
      key: "reminder",
      node: <Bell size={12} color={palette.textSecondary} />,
    });
  }

  if (task.notes?.trim()) {
    metaItems.push({
      key: "notes",
      node: <FileText size={12} color={palette.textSecondary} />,
    });
  }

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
              accessibilityLabel="移动到其他列表"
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
          style={[
            styles.card,
            { backgroundColor: palette.card },
            recurringOverdue && {
              borderBottomWidth: 2,
              borderBottomColor: palette.dark ? "#8b6d1f" : "#d99a1e",
            },
          ]}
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
            {task.completed ? (
              <Check
                size={14}
                color={palette.dark ? "#161618" : "#ffffff"}
                strokeWidth={3}
              />
            ) : null}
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

            {metaItems.length > 0 ? (
              <View style={styles.metaRow}>
                {metaItems.map((item, idx) => (
                  <Fragment key={item.key}>
                    {idx > 0 ? (
                      <Text
                        style={[styles.metaDot, { color: palette.textMuted }]}
                      >
                        ·
                      </Text>
                    ) : null}
                    {item.node}
                  </Fragment>
                ))}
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
    marginBottom: 5,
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
    gap: 5,
  },
  metaDot: {
    fontSize: 12.5,
    fontWeight: "600",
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
