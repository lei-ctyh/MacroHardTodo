import {
  Calendar,
  CheckCircle2,
  Copy,
  FolderInput,
  Star,
  Sun,
  Trash2,
} from "lucide-react-native";
import { addDaysISO, todayISO, type Task } from "@macrohard-todo/core";
import { usePalette } from "../theme/colors";
import { ActionSheet, type ActionSheetItem } from "./ActionSheet";

interface TaskActionSheetProps {
  task: Task | null;
  listName?: string;
  onClose: () => void;
  onToggleMyDay: (task: Task) => void;
  onToggleStar: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  onSetDueDate: (task: Task, dueDate: string) => void;
  onPickDueDate: (task: Task) => void;
  onMoveToList: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onDelete: (task: Task) => void;
}

/** 任务长按底部动作面板（完整对齐 PC 端右键 TaskContextMenu） */
export function TaskActionSheet({
  task,
  listName,
  onClose,
  onToggleMyDay,
  onToggleStar,
  onToggleComplete,
  onSetDueDate,
  onPickDueDate,
  onMoveToList,
  onDuplicate,
  onDelete,
}: TaskActionSheetProps) {
  const palette = usePalette();
  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);

  const items: ActionSheetItem[] = task
    ? [
        {
          key: "myday",
          label: task.myDay === today ? "从“我的一天”中移除" : "添加到“我的一天”",
          icon: (
            <Sun
              size={19}
              color={task.myDay === today ? palette.accent : palette.textSecondary}
            />
          ),
          accent: task.myDay === today,
          onPress: () => onToggleMyDay(task),
        },
        {
          key: "star",
          label: task.importance === "high" ? "取消重要标记" : "标记为重要",
          icon: (
            <Star
              size={19}
              color={
                task.importance === "high" ? palette.accent : palette.textSecondary
              }
              fill={
                task.importance === "high" ? palette.accent : "transparent"
              }
            />
          ),
          accent: task.importance === "high",
          onPress: () => onToggleStar(task),
        },
        {
          key: "complete",
          label: task.completed ? "标记为未完成" : "标记为已完成",
          icon: (
            <CheckCircle2
              size={19}
              color={task.completed ? palette.accent : palette.textSecondary}
            />
          ),
          onPress: () => onToggleComplete(task),
        },
        {
          key: "due-today",
          label: "今天到期",
          sublabel: today,
          icon: <Calendar size={19} color={palette.textSecondary} />,
          dividerBefore: true,
          onPress: () => onSetDueDate(task, today),
        },
        {
          key: "due-tomorrow",
          label: "明天到期",
          sublabel: tomorrow,
          icon: <Calendar size={19} color={palette.textSecondary} />,
          onPress: () => onSetDueDate(task, tomorrow),
        },
        {
          key: "due-pick",
          label: "选择截止日期…",
          icon: <Calendar size={19} color={palette.textSecondary} />,
          onPress: () => onPickDueDate(task),
        },
        {
          key: "move",
          label: "移动到其他清单…",
          icon: <FolderInput size={19} color={palette.textSecondary} />,
          dividerBefore: true,
          onPress: () => onMoveToList(task),
        },
        {
          key: "duplicate",
          label: "复制任务",
          icon: <Copy size={19} color={palette.textSecondary} />,
          onPress: () => onDuplicate(task),
        },
        {
          key: "delete",
          label: "删除任务",
          icon: <Trash2 size={19} color={palette.danger} />,
          danger: true,
          dividerBefore: true,
          onPress: () => onDelete(task),
        },
      ]
    : [];

  return (
    <ActionSheet
      visible={Boolean(task)}
      title={task?.title}
      subtitle={listName ? `清单：${listName}` : undefined}
      items={items}
      onClose={onClose}
    />
  );
}
