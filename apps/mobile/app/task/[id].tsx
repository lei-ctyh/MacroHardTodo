import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUpRight,
  Bell,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  FileText,
  FolderInput,
  FolderOpen,
  Image as ImageIcon,
  Paperclip,
  Plus,
  Repeat,
  Share2,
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
  type Attachment,
} from "@macrohard-todo/core";
import {
  mobileAdapter,
  resolveAttachmentUri,
  setPendingAttachmentMeta,
} from "../../src/adapter/mobileAdapter";
import { ActionSheet } from "../../src/components/ActionSheet";
import { DatePickerSheet } from "../../src/components/DatePickerSheet";
import { MoveToListSheet } from "../../src/components/MoveToListSheet";
import { NotesSheetModal } from "../../src/components/NotesSheetModal";
import { ReminderPickerSheet } from "../../src/components/ReminderPickerSheet";
import { RepeatPickerSheet } from "../../src/components/RepeatPickerSheet";
import { useMobileStore } from "../../src/store/useMobileStore";
import { usePalette } from "../../src/theme/colors";

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const addAttachment = useMobileStore((s) => s.addAttachment);
  const removeAttachment = useMobileStore((s) => s.removeAttachment);
  const ensureAttachment = useMobileStore((s) => s.ensureAttachment);

  const [stepDraft, setStepDraft] = useState("");
  const [dueSheetOpen, setDueSheetOpen] = useState(false);
  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [repeatSheetOpen, setRepeatSheetOpen] = useState(false);
  const [moveSheetOpen, setMoveSheetOpen] = useState(false);
  const [notesSheetOpen, setNotesSheetOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [openingAttId, setOpeningAttId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    uri: string;
    name: string;
    relPath: string;
  } | null>(null);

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

  const activeAttachments = (task.attachments ?? []).filter(
    (a) => !a.deletedAt,
  );

  const savePickedAttachment = async (
    uri: string,
    preferredName?: string | null,
    preferredMime?: string | null,
  ) => {
    setAttaching(true);
    try {
      setPendingAttachmentMeta(uri, preferredName, preferredMime);
      await addAttachment(task.id, uri);
    } catch (err) {
      Alert.alert(
        "添加附件失败",
        err instanceof Error ? err.message : String(err),
      );
    } finally {
      setAttaching(false);
    }
  };

  const handlePickFromCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("需要相机权限", "请在系统设置中允许访问相机后再试。");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const fallbackName = `照片_${Date.now()}.jpg`;
      await savePickedAttachment(
        asset.uri,
        asset.fileName || fallbackName,
        asset.mimeType,
      );
    } catch (err) {
      Alert.alert(
        "拍照失败",
        err instanceof Error ? err.message : String(err),
      );
    }
  };

  const handlePickFromLibrary = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("需要相册权限", "请在系统设置中允许访问照片后再试。");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        quality: 0.9,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      await savePickedAttachment(asset.uri, asset.fileName, asset.mimeType);
    } catch (err) {
      Alert.alert(
        "选择照片失败",
        err instanceof Error ? err.message : String(err),
      );
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      await savePickedAttachment(asset.uri, asset.name, asset.mimeType);
    } catch (err) {
      Alert.alert(
        "选择文件失败",
        err instanceof Error ? err.message : String(err),
      );
    }
  };

  const handleOpenAttachment = async (att: Attachment) => {
    setOpeningAttId(att.id);
    try {
      const ok = await ensureAttachment(att.relPath);
      if (!ok) {
        Alert.alert(
          "无法打开附件",
          "该附件尚未下载到本地，请先完成一次 WebDAV 同步后再试。",
        );
        return;
      }
      if (att.mime.startsWith("image/")) {
        setPreviewImage({
          uri: resolveAttachmentUri(att.relPath),
          name: att.name,
          relPath: att.relPath,
        });
        return;
      }
      await mobileAdapter.attachmentReveal(att.relPath);
    } catch (err) {
      Alert.alert(
        "打开附件失败",
        err instanceof Error ? err.message : String(err),
      );
    } finally {
      setOpeningAttId(null);
    }
  };

  const handleRemoveAttachment = (att: Attachment) => {
    if (!db.settings.confirmBeforeDelete) {
      removeAttachment(task.id, att.id);
      return;
    }
    Alert.alert("移除附件", `确定要移除附件“${att.name}”吗？`, [
      { text: "取消", style: "cancel" },
      {
        text: "移除",
        style: "destructive",
        onPress: () => removeAttachment(task.id, att.id),
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <KeyboardAvoidingView
        style={styles.container}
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

        {/* 附件列表 */}
        {activeAttachments.map((att) => {
          const isImg = att.mime.startsWith("image/");
          const sizeText = formatFileSize(att.size);
          return (
            <Pressable
              key={att.id}
              style={[styles.attRow, { borderBottomColor: palette.border }]}
              onPress={() => void handleOpenAttachment(att)}
            >
              <View
                style={[styles.attIconBox, { backgroundColor: palette.bgGrouped }]}
              >
                {openingAttId === att.id ? (
                  <ActivityIndicator size="small" color={palette.accent} />
                ) : isImg ? (
                  <ImageIcon size={18} color={palette.accent} />
                ) : (
                  <FileText size={18} color={palette.accent} />
                )}
              </View>
              <View style={styles.attMeta}>
                <Text
                  numberOfLines={1}
                  style={[styles.attName, { color: palette.text }]}
                >
                  {att.name}
                </Text>
                {sizeText ? (
                  <Text
                    style={[styles.attSize, { color: palette.textMuted }]}
                  >
                    {sizeText}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  handleRemoveAttachment(att);
                }}
                hitSlop={10}
                accessibilityLabel="移除附件"
              >
                <X size={17} color={palette.textMuted} />
              </Pressable>
            </Pressable>
          );
        })}

        {/* 添加文件入口 */}
        <Pressable
          style={[styles.attrRow, { borderBottomColor: palette.border }]}
          onPress={() => setAttachMenuOpen(true)}
          disabled={attaching}
        >
          {attaching ? (
            <ActivityIndicator size="small" color={palette.accent} />
          ) : (
            <Paperclip size={20} color={palette.textSecondary} />
          )}
          <Text style={[styles.attrText, { color: palette.textSecondary }]}>
            {attaching ? "正在保存文件…" : "添加文件"}
          </Text>
        </Pressable>

        {/* 备注预览卡片（点击或点「打开」进入独立备注抽屉页） */}
        <Pressable
          style={({ pressed }) => [
            styles.notesPreviewBox,
            pressed && { opacity: 0.78 },
          ]}
          onPress={() => setNotesSheetOpen(true)}
        >
          {task.notes?.trim() ? (
            <>
              <Text
                numberOfLines={6}
                style={[
                  styles.notesPreviewText,
                  { color: palette.textSecondary },
                ]}
              >
                {task.notes}
              </Text>
              <View style={styles.notesOpenRow}>
                <Text style={[styles.notesOpenText, { color: palette.accent }]}>
                  打开
                </Text>
              </View>
            </>
          ) : (
            <Text style={[styles.notesPlaceholder, { color: palette.textMuted }]}>
              添加备注
            </Text>
          )}
        </Pressable>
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
      <NotesSheetModal
        visible={notesSheetOpen}
        taskTitle={task.title}
        value={task.notes ?? ""}
        onSave={(notes) => updateTask(task.id, { notes })}
        onClose={() => setNotesSheetOpen(false)}
      />
      <ActionSheet
        visible={attachMenuOpen}
        title="添加文件"
        onClose={() => setAttachMenuOpen(false)}
        items={[
          {
            key: "camera",
            label: "拍照",
            icon: <Camera size={20} color={palette.textSecondary} />,
            onPress: () => void handlePickFromCamera(),
          },
          {
            key: "library",
            label: "从相册选择照片或视频",
            icon: <ImageIcon size={20} color={palette.textSecondary} />,
            onPress: () => void handlePickFromLibrary(),
          },
          {
            key: "document",
            label: "从文件选取",
            icon: <FolderOpen size={20} color={palette.textSecondary} />,
            onPress: () => void handlePickDocument(),
          },
        ]}
      />
      <Modal
        visible={Boolean(previewImage)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.previewOverlay}>
          <View
            style={[
              styles.previewTopBar,
              { paddingTop: Math.max(insets.top, 16) + 6 },
            ]}
          >
            <Pressable
              onPress={() => setPreviewImage(null)}
              hitSlop={12}
              style={styles.previewBtn}
            >
              <X size={24} color="#ffffff" />
            </Pressable>
            <Text
              numberOfLines={1}
              style={styles.previewTitle}
            >
              {previewImage?.name ?? ""}
            </Text>
            <Pressable
              onPress={() => {
                if (!previewImage) return;
                void mobileAdapter
                  .attachmentReveal(previewImage.relPath)
                  .catch((err) =>
                    Alert.alert(
                      "分享失败",
                      err instanceof Error ? err.message : String(err),
                    ),
                  );
              }}
              hitSlop={12}
              style={styles.previewBtn}
            >
              <Share2 size={21} color="#ffffff" />
            </Pressable>
          </View>
          {previewImage ? (
            <Image
              source={{ uri: previewImage.uri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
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
  notesPreviewBox: {
    paddingVertical: 16,
    gap: 10,
  },
  notesPreviewText: {
    fontSize: 15.5,
    lineHeight: 24,
  },
  notesOpenRow: {
    alignItems: "flex-end",
  },
  notesOpenText: {
    fontSize: 15,
    fontWeight: "500",
  },
  notesPlaceholder: {
    fontSize: 15.5,
    paddingVertical: 4,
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
  attRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  attIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  attMeta: {
    flex: 1,
    gap: 2,
  },
  attName: {
    fontSize: 15,
    fontWeight: "500",
  },
  attSize: {
    fontSize: 12.5,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: "#000000",
  },
  previewTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  previewBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  previewTitle: {
    flex: 1,
    color: "#ffffff",
    fontSize: 15.5,
    fontWeight: "500",
    textAlign: "center",
  },
  previewImage: {
    flex: 1,
    width: "100%",
  },
});
