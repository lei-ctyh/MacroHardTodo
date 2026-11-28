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
  ArrowUpRight,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  FolderInput,
  Paperclip,
  Plus,
  Repeat,
  Star,
  Sun,
  Trash2,
  X,
} from "lucide-react-native";
import {
  describeRecurrence,
  dueLabel,
  isOverdue,
  listById,
  nextOccurrenceOnOrAfter,
  reminderLabel,
  taskById,
  todayISO,
} from "@macrohard-todo/core";
import { DatePickerSheet } from "../../src/components/DatePickerSheet";
import { MoveToListSheet } from "../../src/components/MoveToListSheet";
import { ReminderPickerSheet } from "../../src/components/ReminderPickerSheet";
import { RepeatPickerSheet } from "../../src/components/RepeatPickerSheet";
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
  const addTask = useMobileStore((s) => s.addTask);
  const addStep = useMobileStore((s) => s.addStep);
  const toggleStep = useMobileStore((s) => s.toggleStep);
  const deleteStep = useMobileStore((s) => s.deleteStep);

  const [stepDraft, setStepDraft] = useState("");
  const [dueSheetOpen, setDueSheetOpen] = useState(false);
  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [repeatSheetOpen, setRepeatSheetOpen] = useState(false);
  const [moveSheetOpen, setMoveSheetOpen] = useState(false);

  const task = useMemo(() => taskById(db, id ?? null), [db, id]);
  const ownerList = useMemo(
    () => (task ? listById(db, task.listId) : undefined),
    [db, task],
  );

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

  const handlePromoteStep = (stepId: string, title: string) => {
    Alert.alert("提升为任务", `将步骤“${title}”转为「${ownerList?.name ?? "任务"}」中的独立任务？`, [
      { text: "取消", style: "cancel" },
      {
        text: "提升",
        onPress: () => {
          addTask({ listId: task.listId, title });
          deleteStep(task.id, stepId);
        },
      },
    ]);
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
            {from || ownerList?.name || "返回"}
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

        {/* 步骤列表（支持勾选、提升为任务、删除） */}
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
            <Pressable
              onPress={() => handlePromoteStep(step.id, step.title)}
              hitSlop={8}
              accessibilityLabel="提升为任务"
            >
              <ArrowUpRight size={16} color={palette.textMuted} />
            </Pressable>
            <Pressable
              onPress={() => deleteStep(task.id, step.id)}
              hitSlop={8}
              accessibilityLabel="删除步骤"
            >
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
          onPress={() => setReminderSheetOpen(true)}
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
          onPress={() => setDueSheetOpen(true)}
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
          onPress={() => setRepeatSheetOpen(true)}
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

        {/* 逾期定期任务提示卡 */}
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

        {/* 所属清单（点击可移动到其他清单） */}
        <Pressable
          style={[styles.attrRow, { borderBottomColor: palette.border }]}
          onPress={() => setMoveSheetOpen(true)}
        >
          <FolderInput size={20} color={palette.textSecondary} />
          <Text style={[styles.attrText, { color: palette.textSecondary }]}>
            清单：{ownerList?.name ?? "任务"}
          </Text>
        </Pressable>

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

      <DatePickerSheet
        visible={dueSheetOpen}
        value={task.dueDate}
        timeValue={task.dueTime}
        weekStartsOn={db.settings.weekStartsOn}
        onClose={() => setDueSheetOpen(false)}
        onConfirm={(dueDate, dueTime) => updateTask(task.id, { dueDate, dueTime })}
      />
      <ReminderPickerSheet
        visible={reminderSheetOpen}
        value={task.reminderAt}
        weekStartsOn={db.settings.weekStartsOn}
        onClose={() => setReminderSheetOpen(false)}
        onConfirm={(reminderAt) => updateTask(task.id, { reminderAt })}
      />
      <RepeatPickerSheet
        visible={repeatSheetOpen}
        value={task.recurrence}
        onClose={() => setRepeatSheetOpen(false)}
        onConfirm={(recurrence) =>
          updateTask(task.id, {
            recurrence,
            dueDate: recurrence ? (task.dueDate ?? today) : task.dueDate,
          })
        }
      />
      <MoveToListSheet
        task={moveSheetOpen ? task : null}
        onClose={() => setMoveSheetOpen(false)}
      />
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
