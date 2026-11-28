import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  Paperclip,
  Plus,
  Repeat,
  Star,
  Sun,
  Trash2,
  X,
} from "lucide-react-native";
import {
  addDaysISO,
  dateToISO,
  describeRecurrence,
  dueLabel,
  isOverdue,
  nextOccurrenceOnOrAfter,
  reminderLabel,
  taskById,
  todayISO,
} from "@macrohard-todo/core";
import { useMobileStore } from "../../src/store/useMobileStore";
import { usePalette } from "../../src/theme/colors";

export default function TaskDetailScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const db = useMobileStore((s) => s.db);
  const toggleComplete = useMobileStore((s) => s.toggleComplete);
  const toggleImportance = useMobileStore((s) => s.toggleImportance);
  const updateTask = useMobileStore((s) => s.updateTask);
  const setMyDay = useMobileStore((s) => s.setMyDay);
  const deleteTask = useMobileStore((s) => s.deleteTask);
  const addStep = useMobileStore((s) => s.addStep);
  const toggleStep = useMobileStore((s) => s.toggleStep);
  const deleteStep = useMobileStore((s) => s.deleteStep);

  const [stepDraft, setStepDraft] = useState("");
  const task = useMemo(() => taskById(db, id ?? null), [db, id]);

  if (!task || task.deletedAt) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: palette.bg, paddingTop: insets.top + 16 },
        ]}
      >
        <Pressable style={styles.backRow} onPress={() => router.back()}>
          <ChevronLeft size={24} color={palette.accent} />
          <Text style={[styles.backText, { color: palette.accent }]}>返回</Text>
        </Pressable>
        <View style={styles.emptyWrap}>
          <Text style={{ color: palette.textSecondary }}>任务不存在或已删除</Text>
        </View>
      </View>
    );
  }

  const today = todayISO();
  const inMyDay = task.myDay === today;
  const overdue = !task.completed && isOverdue(task.dueDate, task.dueTime);
  const activeSteps = task.steps
    .filter((s) => !s.deletedAt)
    .sort((a, b) => a.order - b.order);

  const jumpTarget =
    overdue && task.recurrence && task.dueDate
      ? nextOccurrenceOnOrAfter(task.dueDate, task.recurrence, today)
      : null;

  const createdDate = new Date(task.createdAt);
  const createdLabel = `创建于 ${createdDate.getMonth() + 1}月${createdDate.getDate()}日 周${"日一二三四五六"[createdDate.getDay()]}`;

  const handleQuickDue = () => {
    Alert.alert("设置截止日期", undefined, [
      { text: "今天", onPress: () => updateTask(task.id, { dueDate: today }) },
      {
        text: "明天",
        onPress: () => updateTask(task.id, { dueDate: addDaysISO(today, 1) }),
      },
      {
        text: "下周",
        onPress: () => updateTask(task.id, { dueDate: addDaysISO(today, 7) }),
      },
      { text: "取消", style: "cancel" },
    ]);
  };

  const handleQuickRepeat = () => {
    Alert.alert("设置重复规则", undefined, [
      {
        text: "每天",
        onPress: () =>
          updateTask(task.id, {
            recurrence: { freq: "daily", interval: 1 },
            dueDate: task.dueDate ?? today,
          }),
      },
      {
        text: "工作日",
        onPress: () =>
          updateTask(task.id, {
            recurrence: { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] },
            dueDate: task.dueDate ?? today,
          }),
      },
      {
        text: "每周",
        onPress: () =>
          updateTask(task.id, {
            recurrence: { freq: "weekly", interval: 1 },
            dueDate: task.dueDate ?? today,
          }),
      },
      {
        text: "每月",
        onPress: () =>
          updateTask(task.id, {
            recurrence: { freq: "monthly", interval: 1 },
            dueDate: task.dueDate ?? today,
          }),
      },
      {
        text: "每年",
        onPress: () =>
          updateTask(task.id, {
            recurrence: { freq: "yearly", interval: 1 },
            dueDate: task.dueDate ?? today,
          }),
      },
      { text: "取消", style: "cancel" },
    ]);
  };

  const handleQuickReminder = () => {
    const in1h = Date.now() + 60 * 60 * 1000;
    const tomorrow9 = new Date();
    tomorrow9.setDate(tomorrow9.getDate() + 1);
    tomorrow9.setHours(9, 0, 0, 0);
    Alert.alert("提醒我", undefined, [
      { text: "1 小时后", onPress: () => updateTask(task.id, { reminderAt: in1h }) },
      {
        text: "明天 09:00",
        onPress: () => updateTask(task.id, { reminderAt: tomorrow9.getTime() }),
      },
      { text: "取消", style: "cancel" },
    ]);
  };

  const handleDelete = () => {
    const perform = () => {
      deleteTask(task.id);
      router.back();
    };
    if (!db.settings.confirmBeforeDelete) {
      perform();
      return;
    }
    Alert.alert("删除任务", `将永久删除任务“${task.title}”？`, [
      { text: "取消", style: "cancel" },
      { text: "删除", style: "destructive", onPress: perform },
    ]);
  };

  const handleSubmitStep = () => {
    const trimmed = stepDraft.trim();
    if (!trimmed) return;
    addStep(task.id, trimmed);
    setStepDraft("");
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* 顶部返回 */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backRow} onPress={() => router.back()} hitSlop={10}>
          <ChevronLeft size={24} color={palette.accent} />
          <Text style={[styles.backText, { color: palette.accent }]}>
            {from || "返回"}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* 标题行 */}
        <View style={styles.titleRow}>
          <Pressable
            style={[
              styles.checkCircle,
              {
                borderColor: task.completed ? palette.accent : palette.textMuted,
                backgroundColor: task.completed ? palette.accent : "transparent",
              },
            ]}
            onPress={() => toggleComplete(task.id)}
            hitSlop={10}
          >
            {task.completed ? (
              <Check size={15} color="#ffffff" strokeWidth={3} />
            ) : null}
          </Pressable>

          <TextInput
            value={task.title}
            onChangeText={(text) => updateTask(task.id, { title: text })}
            multiline
            style={[
              styles.titleInput,
              { color: task.completed ? palette.textMuted : palette.text },
              task.completed && styles.titleDone,
            ]}
          />

          <Pressable onPress={() => toggleImportance(task.id)} hitSlop={10}>
            <Star
              size={22}
              color={
                task.importance === "high" ? palette.accent : palette.textMuted
              }
              fill={
                task.importance === "high" ? palette.accent : "transparent"
              }
            />
          </Pressable>
        </View>

        {/* 步骤列表 */}
        {activeSteps.map((step) => (
          <View
            key={step.id}
            style={[styles.stepRow, { borderBottomColor: palette.border }]}
          >
            <Pressable
              style={[
                styles.stepCheck,
                {
                  borderColor: step.completed ? palette.accent : palette.textMuted,
                  backgroundColor: step.completed ? palette.accent : "transparent",
                },
              ]}
              onPress={() => toggleStep(task.id, step.id)}
              hitSlop={8}
            >
              {step.completed ? (
                <Check size={12} color="#ffffff" strokeWidth={3} />
              ) : null}
            </Pressable>
            <Text
              style={[
                styles.stepTitle,
                { color: step.completed ? palette.textMuted : palette.text },
                step.completed && styles.titleDone,
              ]}
            >
              {step.title}
            </Text>
            <Pressable onPress={() => deleteStep(task.id, step.id)} hitSlop={8}>
              <X size={16} color={palette.textMuted} />
            </Pressable>
          </View>
        ))}

        {/* 添加步骤 */}
        <View style={[styles.attrRow, { borderBottomColor: palette.border }]}>
          <Plus size={20} color={palette.accent} />
          <TextInput
            value={stepDraft}
            onChangeText={setStepDraft}
            placeholder="添加步骤"
            placeholderTextColor={palette.accent}
            returnKeyType="done"
            onSubmitEditing={handleSubmitStep}
            style={[styles.stepInput, { color: palette.text }]}
          />
        </View>

        {/* 添加到我的一天 */}
        <Pressable
          style={[styles.attrRow, { borderBottomColor: palette.border }]}
          onPress={() => setMyDay(task.id, inMyDay ? null : today)}
        >
          <Sun size={20} color={inMyDay ? palette.accent : palette.textSecondary} />
          <Text
            style={[
              styles.attrText,
              { color: inMyDay ? palette.accent : palette.textSecondary },
            ]}
          >
            {inMyDay ? "已添加到“我的一天”" : "添加到“我的一天”"}
          </Text>
          {inMyDay ? (
            <Pressable onPress={() => setMyDay(task.id, null)} hitSlop={10}>
              <X size={17} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </Pressable>

        {/* 提醒我 */}
        <Pressable
          style={[styles.attrRow, { borderBottomColor: palette.border }]}
          onPress={handleQuickReminder}
        >
          <Bell
            size={20}
            color={task.reminderAt ? palette.accent : palette.textSecondary}
          />
          <Text
            style={[
              styles.attrText,
              { color: task.reminderAt ? palette.accent : palette.textSecondary },
            ]}
          >
            {task.reminderAt ? reminderLabel(task.reminderAt) : "提醒我"}
          </Text>
          {task.reminderAt ? (
            <Pressable
              onPress={() => updateTask(task.id, { reminderAt: undefined })}
              hitSlop={10}
            >
              <X size={17} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </Pressable>

        {/* 截止日期 */}
        <Pressable
          style={[styles.attrRow, { borderBottomColor: palette.border }]}
          onPress={handleQuickDue}
        >
          <Calendar
            size={20}
            color={
              overdue
                ? palette.danger
                : task.dueDate
                  ? palette.accent
                  : palette.textSecondary
            }
          />
          <Text
            style={[
              styles.attrText,
              {
                color: overdue
                  ? palette.danger
                  : task.dueDate
                    ? palette.accent
                    : palette.textSecondary,
              },
            ]}
          >
            {task.dueDate
              ? `${dueLabel(task.dueDate, task.dueTime)} 到期`
              : "添加截止日期"}
          </Text>
          {task.dueDate ? (
            <Pressable
              onPress={() =>
                updateTask(task.id, { dueDate: undefined, dueTime: undefined })
              }
              hitSlop={10}
            >
              <X size={17} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </Pressable>

        {/* 重复 */}
        <Pressable
          style={[styles.attrRow, { borderBottomColor: palette.border }]}
          onPress={handleQuickRepeat}
        >
          <Repeat
            size={20}
            color={task.recurrence ? palette.accent : palette.textSecondary}
          />
          <Text
            style={[
              styles.attrText,
              { color: task.recurrence ? palette.accent : palette.textSecondary },
            ]}
          >
            {task.recurrence ? describeRecurrence(task.recurrence) : "重复"}
          </Text>
          {task.recurrence ? (
            <Pressable
              onPress={() => updateTask(task.id, { recurrence: undefined })}
              hitSlop={10}
            >
              <X size={17} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </Pressable>

        {/* 逾期定期任务提示卡（与截图 1 保持一致） */}
        {jumpTarget ? (
          <View style={[styles.warnCard, { backgroundColor: palette.warnBg }]}>
            <Text style={[styles.warnTitle, { color: palette.warnText }]}>
              清理未完成的任务
            </Text>
            <Text style={[styles.warnBody, { color: palette.warnText }]}>
              尚未将某些定期任务标记为已完成。是否要跳过未完成的实例并跳转到当前任务（
              {jumpTarget}）？
            </Text>
            <Pressable
              style={styles.warnBtn}
              onPress={() => updateTask(task.id, { dueDate: jumpTarget })}
            >
              <Text style={[styles.warnBtnText, { color: palette.warnText }]}>
                跳转到当前任务
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* 附件入口（Phase 3 接入原生文件/相册选择器） */}
        <View style={[styles.attrRow, { borderBottomColor: palette.border }]}>
          <Paperclip size={20} color={palette.textSecondary} />
          <Text style={[styles.attrText, { color: palette.textSecondary }]}>
            {(task.attachments?.filter((a) => !a.deletedAt).length ?? 0) > 0
              ? `附件 (${task.attachments?.filter((a) => !a.deletedAt).length})`
              : "添加文件"}
          </Text>
        </View>

        {/* 备注 */}
        <TextInput
          value={task.notes ?? ""}
          onChangeText={(notes) => updateTask(task.id, { notes })}
          placeholder="添加备注"
          placeholderTextColor={palette.textMuted}
          multiline
          textAlignVertical="top"
          style={[styles.notesInput, { color: palette.text }]}
        />
      </ScrollView>

      {/* 固定底部创建日期 + 删除 */}
      <View
        style={[
          styles.footer,
          {
            borderTopColor: palette.border,
            backgroundColor: palette.bg,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <View style={{ width: 24 }} />
        <Text style={[styles.createdText, { color: palette.textMuted }]}>
          {createdLabel}
        </Text>
        <Pressable onPress={handleDelete} hitSlop={10} accessibilityLabel="删除任务">
          <Trash2 size={20} color={palette.textSecondary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  backText: {
    fontSize: 17,
    fontWeight: "500",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  titleInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: "600",
    padding: 0,
  },
  titleDone: {
    textDecorationLine: "line-through",
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    paddingLeft: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stepCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTitle: {
    flex: 1,
    fontSize: 15,
  },
  stepInput: {
    flex: 1,
    fontSize: 15.5,
    padding: 0,
  },
  attrRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  attrText: {
    flex: 1,
    fontSize: 15.5,
  },
  warnCard: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 14,
    gap: 8,
  },
  warnTitle: {
    fontSize: 15.5,
    fontWeight: "600",
  },
  warnBody: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  warnBtn: {
    alignSelf: "flex-end",
    paddingTop: 4,
  },
  warnBtnText: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  notesInput: {
    minHeight: 140,
    paddingVertical: 16,
    fontSize: 15.5,
    lineHeight: 24,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  createdText: {
    fontSize: 13.5,
  },
});
