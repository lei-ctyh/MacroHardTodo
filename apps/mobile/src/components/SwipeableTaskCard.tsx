import { Fragment, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { RectButton } from "react-native-gesture-handler";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import {
  Bell,
  Calendar,
  Check,
  FileText,
  FolderInput,
  Paperclip,
  Repeat,
  Star,
  Sun,
  Trash2,
} from "lucide-react-native";
import {
  dueDateLabel,
  isOverdue,
  isTaskInMyDay,
  todayISO,
  type Task,
} from "@macrohard-todo/core";
import { useI18n } from "../hooks/useI18n";
import { usePalette } from "../theme/colors";

interface SwipeableTaskCardProps {
  task: Task;
  accentColor: string;
  listName?: string;
  showListName?: boolean;
  showMyDay?: boolean;
  includeDueToday?: boolean;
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
  showMyDay = true,
  includeDueToday = true,
  onPress,
  onLongPress,
  onToggleComplete,
  onToggleStar,
  onToggleMyDay,
  onMoveToList,
  onDelete,
}: SwipeableTaskCardProps) {
  const palette = usePalette();
  const { locale, t } = useI18n();
  const swipeRef = useRef<SwipeableMethods | null>(null);
  const today = todayISO();
  const activeSteps = task.steps.filter((s) => !s.deletedAt);
  const doneSteps = activeSteps.filter((s) => s.completed).length;
  const activeAttachments = (task.attachments ?? []).filter(
    (a) => !a.deletedAt,
  );
  const dueText = dueDateLabel(task.dueDate, locale);
  const pastDue = isOverdue(task.dueDate, task.dueTime);
  const overdue = !task.completed && pastDue;
  const recurringOverdue = overdue && Boolean(task.recurrence);
  const manuallyInMyDay = task.myDay === today;
  const inMyDay = isTaskInMyDay(task, today, includeDueToday);

  const closeAnd = (fn: () => void) => () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    swipeRef.current?.close();
    fn();
  };

  const metaItems: { key: string; node: ReactNode }[] = [];

  if (showMyDay && inMyDay) {
    metaItems.push({
      key: "myday",
      node: (
        <View style={styles.metaChip}>
          <Sun size={12} color={palette.textSecondary} />
          <Text style={[styles.metaText, { color: palette.textSecondary }]}>
            {t("view.myday")}
          </Text>
        </View>
      ),
    });
  }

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

  if (activeAttachments.length > 0) {
    metaItems.push({
      key: "attachments",
      node: <Paperclip size={12} color={palette.textSecondary} />,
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
            <RectButton
              style={[
                styles.actionBox,
                { backgroundColor: palette.swipeMyDay },
              ]}
              onPress={closeAnd(onToggleMyDay)}
              accessibilityLabel={
                manuallyInMyDay ? t("task.removeFromMyDayShort") : t("task.addToMyDay")
              }
            >
              <Sun size={20} color="#ffffff" />
              <Text style={styles.actionLabel}>
                {manuallyInMyDay ? t("task.swipeRemove") : t("view.myday")}
              </Text>
            </RectButton>
            <RectButton
              style={[
                styles.actionBox,
                { backgroundColor: palette.swipeMove },
              ]}
              onPress={closeAnd(onMoveToList)}
              accessibilityLabel={t("list.moveToList")}
            >
              <FolderInput size={20} color="#ffffff" />
              <Text style={styles.actionLabel}>{t("task.swipeMove")}</Text>
            </RectButton>
          </View>
        )}
        renderRightActions={() => (
          <RectButton
            style={[
              styles.actionBox,
              styles.rightAction,
              { backgroundColor: palette.swipeDelete },
            ]}
            onPress={closeAnd(onDelete)}
            accessibilityLabel={t("task.delete")}
          >
            <Trash2 size={20} color="#ffffff" />
            <Text style={styles.actionLabel}>{t("common.delete")}</Text>
          </RectButton>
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
            accessibilityLabel={
              task.completed ? t("task.uncomplete") : t("task.complete")
            }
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
            accessibilityLabel={
              task.importance === "high"
                ? t("task.unmarkImportant")
                : t("task.markImportant")
            }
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
    width: 72,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  actionLabel: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "600",
  },
  rightAction: {
    width: 74,
  },
});
