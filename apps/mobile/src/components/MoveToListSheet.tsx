import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, Home, ListTodo } from "lucide-react-native";
import {
  DEFAULT_LIST_ID,
  activeLists,
  splitLeadingEmoji,
  type Task,
} from "@macrohard-todo/core";
import { useMobileStore } from "../store/useMobileStore";
import { usePalette } from "../theme/colors";

interface MoveToListSheetProps {
  task: Task | null;
  onClose: () => void;
}

export function MoveToListSheet({ task, onClose }: MoveToListSheetProps) {
  const palette = usePalette();
  const db = useMobileStore((s) => s.db);
  const moveTask = useMobileStore((s) => s.moveTask);
  const lists = activeLists(db);

  return (
    <Modal
      visible={Boolean(task)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <Text style={[styles.header, { color: palette.text }]}>
            移动到其他清单
          </Text>
          <ScrollView style={styles.list}>
            {lists.map((list) => {
              const selected = task?.listId === list.id;
              const { emoji, text } = splitLeadingEmoji(list.name);
              return (
                <Pressable
                  key={list.id}
                  style={[styles.row, { borderBottomColor: palette.border }]}
                  onPress={() => {
                    if (task && !selected) moveTask(task.id, list.id);
                    onClose();
                  }}
                >
                  <View style={styles.rowLeft}>
                    {list.id === DEFAULT_LIST_ID ? (
                      <Home size={18} color={palette.accent} />
                    ) : emoji ? (
                      <Text style={styles.emoji}>{emoji}</Text>
                    ) : (
                      <ListTodo size={18} color={palette.accent} />
                    )}
                    <Text style={[styles.rowLabel, { color: palette.text }]}>
                      {text || list.name}
                    </Text>
                  </View>
                  {selected ? <Check size={18} color={palette.accent} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 32,
    maxHeight: "65%",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 10,
  },
  list: {
    flexGrow: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  emoji: {
    fontSize: 18,
  },
  rowLabel: {
    fontSize: 16,
  },
});
