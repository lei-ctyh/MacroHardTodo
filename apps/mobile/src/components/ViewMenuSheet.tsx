import { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowUpDown,
  Check,
  ChevronRight,
  Edit3,
  Folder,
  FolderMinus,
  Palette,
  RotateCcw,
  Trash2,
} from "lucide-react-native";
import {
  DEFAULT_LIST_ID,
  SORT_OPTIONS,
  THEME_COLORS,
  THEME_PRESETS,
  parseGradientStops,
  type ListTheme,
  type SortKey,
  type TaskGroup,
} from "@macrohard-todo/core";
import { PRESET_BACKGROUNDS } from "../theme/backgrounds";
import { usePalette } from "../theme/colors";

interface ViewMenuSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  isCustomList: boolean;
  listId?: string;
  currentSort: SortKey;
  currentTheme?: ListTheme;
  groups?: TaskGroup[];
  currentGroupId?: string;
  confirmBeforeDelete?: boolean;
  onSelectSort: (sort: SortKey) => void;
  onSelectTheme: (theme: ListTheme | undefined) => void;
  onRenameList?: (name: string) => void;
  onMoveToGroup?: (groupId: string | undefined) => void;
  onDeleteList?: () => void;
}

type SubMode = "main" | "rename" | "group";

export function ViewMenuSheet({
  visible,
  onClose,
  title,
  isCustomList,
  listId,
  currentSort,
  currentTheme,
  groups = [],
  currentGroupId,
  confirmBeforeDelete = true,
  onSelectSort,
  onSelectTheme,
  onRenameList,
  onMoveToGroup,
  onDeleteList,
}: ViewMenuSheetProps) {
  const palette = usePalette();
  const [mode, setMode] = useState<SubMode>("main");
  const [draftName, setDraftName] = useState(title);

  const canManageList = Boolean(
    isCustomList && listId && listId !== DEFAULT_LIST_ID,
  );
  const currentGroupName = groups.find((g) => g.id === currentGroupId)?.name;

  const closeAll = () => {
    setMode("main");
    onClose();
  };

  const openRename = () => {
    setDraftName(title);
    setMode("rename");
  };

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && onRenameList) onRenameList(trimmed);
    closeAll();
  };

  const confirmDelete = () => {
    if (!confirmBeforeDelete) {
      closeAll();
      onDeleteList?.();
      return;
    }
    Alert.alert(
      "删除列表",
      `将删除列表“${title}”，其中的任务会自动保留并移动到默认「任务」列表。`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: () => {
            closeAll();
            onDeleteList?.();
          },
        },
      ],
    );
  };

  const headerLabel =
    mode === "rename"
      ? "重命名列表"
      : mode === "group"
        ? "移动到分组"
        : "列表选项";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={closeAll}
    >
      <Pressable style={styles.backdrop} onPress={closeAll}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.headerRow}>
            {mode !== "main" ? (
              <Pressable onPress={() => setMode("main")} hitSlop={10}>
                <Text style={{ color: palette.accent, fontSize: 15 }}>返回</Text>
              </Pressable>
            ) : (
              <View style={styles.headerSpacer} />
            )}
            <Text style={[styles.headerTitle, { color: palette.text }]}>
              {headerLabel}
            </Text>
            <Pressable
              style={styles.headerRight}
              onPress={mode === "rename" ? commitRename : closeAll}
              hitSlop={10}
            >
              <Text style={{ color: palette.accent, fontSize: 15, fontWeight: "600" }}>
                {mode === "rename" ? "保存" : "完成"}
              </Text>
            </Pressable>
          </View>

          {mode === "rename" ? (
            <View style={styles.renameBox}>
              <TextInput
                autoFocus
                value={draftName}
                onChangeText={setDraftName}
                placeholder="输入新的列表名称"
                placeholderTextColor={palette.textMuted}
                clearButtonMode="while-editing"
                returnKeyType="done"
                onSubmitEditing={commitRename}
                style={[
                  styles.renameInput,
                  { color: palette.text, borderColor: palette.border },
                ]}
              />
            </View>
          ) : mode === "group" ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
            >
              {currentGroupId ? (
                <Pressable
                  style={[
                    styles.groupPickRow,
                    { borderBottomColor: palette.border },
                  ]}
                  onPress={() => {
                    onMoveToGroup?.(undefined);
                    closeAll();
                  }}
                >
                  <FolderMinus size={18} color={palette.textSecondary} />
                  <Text style={[styles.actionText, { color: palette.text, flex: 1 }]}>
                    移出分组
                  </Text>
                </Pressable>
              ) : null}
              {groups.map((g) => {
                const selected = g.id === currentGroupId;
                return (
                  <Pressable
                    key={g.id}
                    style={[
                      styles.groupPickRow,
                      { borderBottomColor: palette.border },
                    ]}
                    onPress={() => {
                      onMoveToGroup?.(g.id);
                      closeAll();
                    }}
                  >
                    <Folder size={18} color={palette.accent} />
                    <Text
                      style={[styles.actionText, { color: palette.text, flex: 1 }]}
                    >
                      {g.name}
                    </Text>
                    {selected ? (
                      <Check size={18} color={palette.accent} strokeWidth={2.5} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
            >
              {/* 自定义列表快捷操作：置顶显示，无需滚动即可重命名/移分组/删除 */}
              {canManageList ? (
                <View
                  style={[
                    styles.topActionsCard,
                    {
                      backgroundColor: palette.bgGrouped,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Pressable
                    style={[
                      styles.actionRow,
                      { borderBottomColor: palette.border },
                    ]}
                    onPress={openRename}
                  >
                    <Edit3 size={18} color={palette.text} />
                    <Text style={[styles.actionText, { color: palette.text, flex: 1 }]}>
                      重命名列表
                    </Text>
                    <ChevronRight size={16} color={palette.textMuted} />
                  </Pressable>

                  {groups.length > 0 && onMoveToGroup ? (
                    <Pressable
                      style={[
                        styles.actionRow,
                        { borderBottomColor: palette.border },
                      ]}
                      onPress={() => setMode("group")}
                    >
                      <Folder size={18} color={palette.text} />
                      <Text
                        style={[styles.actionText, { color: palette.text, flex: 1 }]}
                      >
                        移动到分组
                      </Text>
                      {currentGroupName ? (
                        <Text
                          style={{ color: palette.textSecondary, fontSize: 13.5 }}
                          numberOfLines={1}
                        >
                          {currentGroupName}
                        </Text>
                      ) : null}
                      <ChevronRight size={16} color={palette.textMuted} />
                    </Pressable>
                  ) : null}

                  <Pressable
                    style={[styles.actionRow, { borderBottomWidth: 0 }]}
                    onPress={confirmDelete}
                  >
                    <Trash2 size={18} color={palette.danger} />
                    <Text style={[styles.actionText, { color: palette.danger }]}>
                      删除列表
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {/* 排序方式 */}
              <View style={styles.sectionHeader}>
                <ArrowUpDown size={15} color={palette.textSecondary} />
                <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
                  排序方式
                </Text>
              </View>
              <View style={styles.sortWrap}>
                {SORT_OPTIONS.map((opt) => {
                  const active = currentSort === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      style={[
                        styles.sortChip,
                        {
                          borderColor: active ? palette.accent : palette.border,
                          backgroundColor: active
                            ? palette.accent
                            : palette.bgGrouped,
                        },
                      ]}
                      onPress={() => onSelectSort(opt.key)}
                    >
                      <Text
                        style={[
                          styles.sortChipText,
                          { color: active ? "#ffffff" : palette.text },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* 主题颜色 */}
              <View style={styles.sectionHeader}>
                <Palette size={15} color={palette.textSecondary} />
                <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
                  主题颜色
                </Text>
                {currentTheme ? (
                  <Pressable
                    style={styles.resetBtn}
                    onPress={() => onSelectTheme(undefined)}
                    hitSlop={8}
                  >
                    <RotateCcw size={13} color={palette.accent} />
                    <Text style={{ color: palette.accent, fontSize: 12.5 }}>
                      恢复默认
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.swatchRow}
              >
                {THEME_COLORS.map((c) => {
                  const stops = parseGradientStops(c.value) ?? ["#5f7dc6", "#7d97dd"];
                  const selected = currentTheme?.color === c.value;
                  return (
                    <Pressable
                      key={c.name}
                      style={styles.swatchItem}
                      onPress={() => onSelectTheme({ color: c.value })}
                    >
                      <LinearGradient
                        colors={stops}
                        style={[
                          styles.colorCircle,
                          selected && { borderWidth: 2.5, borderColor: palette.accent },
                        ]}
                      >
                        {selected ? (
                          <Check
                            size={16}
                            color={c.light ? "#1c1c1e" : "#ffffff"}
                            strokeWidth={3}
                          />
                        ) : null}
                      </LinearGradient>
                      <Text
                        style={[styles.swatchLabel, { color: palette.textSecondary }]}
                        numberOfLines={1}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* 壁纸 */}
              <Text
                style={[
                  styles.sectionTitle,
                  { color: palette.textSecondary, marginTop: 12, marginBottom: 8 },
                ]}
              >
                壁纸
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.swatchRow}
              >
                {THEME_PRESETS.map((preset) => {
                  const selected = currentTheme?.preset === preset.id;
                  const src = PRESET_BACKGROUNDS[preset.id];
                  return (
                    <Pressable
                      key={preset.id}
                      style={styles.wallItem}
                      onPress={() => onSelectTheme({ preset: preset.id })}
                    >
                      <View
                        style={[
                          styles.wallThumbWrap,
                          selected && { borderWidth: 2.5, borderColor: palette.accent },
                        ]}
                      >
                        {src ? (
                          <Image source={src} style={styles.wallThumb} resizeMode="cover" />
                        ) : null}
                        {selected ? (
                          <View style={styles.wallCheck}>
                            <Check size={14} color="#ffffff" strokeWidth={3} />
                          </View>
                        ) : null}
                      </View>
                      <Text
                        style={[styles.swatchLabel, { color: palette.textSecondary }]}
                        numberOfLines={1}
                      >
                        {preset.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.42)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: "82%",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerSpacer: {
    width: 44,
  },
  headerRight: {
    width: 44,
    alignItems: "flex-end",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  scrollBody: {
    paddingBottom: 12,
  },
  topActionsCard: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginBottom: 14,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionText: {
    fontSize: 15.5,
    fontWeight: "500",
  },
  groupPickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sortWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  sortChipText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  swatchRow: {
    gap: 12,
    paddingVertical: 4,
  },
  swatchItem: {
    alignItems: "center",
    width: 48,
    gap: 5,
  },
  colorCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  swatchLabel: {
    fontSize: 11.5,
  },
  wallItem: {
    alignItems: "center",
    width: 64,
    gap: 5,
  },
  wallThumbWrap: {
    width: 60,
    height: 46,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
  },
  wallThumb: {
    width: "100%",
    height: "100%",
  },
  wallCheck: {
    position: "absolute",
    right: 4,
    bottom: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(37, 100, 207, 0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  renameBox: {
    paddingVertical: 10,
  },
  renameInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
  },
});
