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
  Edit3,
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
  onSelectSort: (sort: SortKey) => void;
  onSelectTheme: (theme: ListTheme | undefined) => void;
  onRenameList?: (name: string) => void;
  onDeleteList?: () => void;
}

export function ViewMenuSheet({
  visible,
  onClose,
  title,
  isCustomList,
  listId,
  currentSort,
  currentTheme,
  onSelectSort,
  onSelectTheme,
  onRenameList,
  onDeleteList,
}: ViewMenuSheetProps) {
  const palette = usePalette();
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(title);

  const canManageList = isCustomList && listId && listId !== DEFAULT_LIST_ID;

  const openRename = () => {
    setDraftName(title);
    setRenaming(true);
  };

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && onRenameList) onRenameList(trimmed);
    setRenaming(false);
    onClose();
  };

  const confirmDelete = () => {
    Alert.alert(
      "删除清单",
      `将删除清单“${title}”，其中的任务会自动保留并移动到默认「任务」清单。`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: () => {
            onClose();
            onDeleteList?.();
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        setRenaming(false);
        onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          setRenaming(false);
          onClose();
        }}
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: palette.text }]}>
              视图选项
            </Text>
            <Pressable
              onPress={() => {
                setRenaming(false);
                onClose();
              }}
              hitSlop={10}
            >
              <Text style={{ color: palette.accent, fontSize: 15, fontWeight: "600" }}>
                完成
              </Text>
            </Pressable>
          </View>

          {renaming ? (
            <View style={styles.renameBox}>
              <TextInput
                autoFocus
                value={draftName}
                onChangeText={setDraftName}
                placeholder="输入新的清单名称（支持前置 Emoji）"
                placeholderTextColor={palette.textMuted}
                onSubmitEditing={commitRename}
                style={[
                  styles.renameInput,
                  { color: palette.text, borderColor: palette.border },
                ]}
              />
              <View style={styles.renameActions}>
                <Pressable onPress={() => setRenaming(false)}>
                  <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                    取消
                  </Text>
                </Pressable>
                <Pressable onPress={commitRename}>
                  <Text style={{ color: palette.accent, fontSize: 15, fontWeight: "600" }}>
                    保存
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
            >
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

              {/* 主题：14 套纯色渐变 */}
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

              {/* 主题：14 套 CC0 实景壁纸 */}
              <Text
                style={[
                  styles.sectionTitle,
                  { color: palette.textSecondary, marginTop: 12, marginBottom: 8 },
                ]}
              >
                实景壁纸（14 套 CC0）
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

              {/* 清单管理 */}
              {canManageList ? (
                <View style={[styles.listActions, { borderTopColor: palette.border }]}>
                  <Pressable style={styles.actionRow} onPress={openRename}>
                    <Edit3 size={18} color={palette.text} />
                    <Text style={[styles.actionText, { color: palette.text }]}>
                      重命名清单
                    </Text>
                  </Pressable>
                  <Pressable style={styles.actionRow} onPress={confirmDelete}>
                    <Trash2 size={18} color={palette.danger} />
                    <Text style={[styles.actionText, { color: palette.danger }]}>
                      删除清单
                    </Text>
                  </Pressable>
                </View>
              ) : null}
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
    maxHeight: "78%",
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
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  scrollBody: {
    paddingBottom: 12,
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
  listActions: {
    marginTop: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
  },
  actionText: {
    fontSize: 15.5,
    fontWeight: "500",
  },
  renameBox: {
    gap: 14,
    paddingVertical: 8,
  },
  renameInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15.5,
  },
  renameActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 20,
  },
});
