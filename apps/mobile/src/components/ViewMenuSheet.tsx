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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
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
  THEME_COLORS,
  THEME_PRESETS,
  getSortOptions,
  parseGradientStops,
  themeColorName,
  themePresetName,
  type ListTheme,
  type SortKey,
  type TaskGroup,
} from "@macrohard-todo/core";
import { useI18n } from "../hooks/useI18n";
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

type SubMode = "main" | "rename" | "sort" | "theme" | "group";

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
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const { locale, t } = useI18n();
  const [mode, setMode] = useState<SubMode>("main");
  const [draftName, setDraftName] = useState(title);

  const canManageList = Boolean(
    isCustomList && listId && listId !== DEFAULT_LIST_ID,
  );
  const sortOptions = getSortOptions(locale);
  const currentGroupName = groups.find((g) => g.id === currentGroupId)?.name;
  const currentSortLabel =
    sortOptions.find((o) => o.key === currentSort)?.label ?? t("sort.manualShort");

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
      t("list.deleteTitle"),
      t("list.deleteMessage", { name: title }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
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
      ? t("list.rename")
      : mode === "sort"
        ? t("sort.label")
        : mode === "theme"
          ? t("theme.change")
          : mode === "group"
            ? t("list.moveToGroup")
            : t("list.options");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={closeAll}
    >
      <Pressable style={styles.backdrop} onPress={closeAll}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: palette.card,
              paddingBottom: insets.bottom + 28,
              minHeight: 336,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.headerRow}>
            {mode !== "main" ? (
              <Pressable
                style={styles.headerLeft}
                onPress={() => setMode("main")}
                hitSlop={10}
              >
                <ChevronLeft size={22} color={palette.accent} />
              </Pressable>
            ) : (
              <View style={styles.headerLeft} />
            )}
            <Text style={[styles.headerTitle, { color: palette.text }]}>
              {headerLabel}
            </Text>
            <Pressable
              style={styles.headerRight}
              onPress={mode === "rename" ? commitRename : closeAll}
              hitSlop={10}
            >
              <Text style={{ color: palette.accent, fontSize: 16, fontWeight: "600" }}>
                {mode === "rename" ? t("common.save") : t("common.done")}
              </Text>
            </Pressable>
          </View>

          {mode === "rename" ? (
            <View style={styles.renameBox}>
              <TextInput
                autoFocus
                value={draftName}
                onChangeText={setDraftName}
                placeholder={t("list.renamePlaceholder")}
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
          ) : mode === "sort" ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.subListBody}
            >
              {sortOptions.map((opt) => {
                const active = currentSort === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={({ pressed }) => [
                      styles.menuRow,
                      pressed && { backgroundColor: palette.bgGrouped },
                    ]}
                    onPress={() => {
                      onSelectSort(opt.key);
                      closeAll();
                    }}
                  >
                    <Text
                      style={[
                        styles.menuRowText,
                        { color: active ? palette.accent : palette.text, flex: 1 },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {active ? (
                      <Check size={19} color={palette.accent} strokeWidth={2.5} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : mode === "theme" ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.themeBody}
            >
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
                  {t("theme.colorsTitle")}
                </Text>
                {currentTheme ? (
                  <Pressable
                    style={styles.resetBtn}
                    onPress={() => onSelectTheme(undefined)}
                    hitSlop={8}
                  >
                    <RotateCcw size={13} color={palette.accent} />
                    <Text style={{ color: palette.accent, fontSize: 13 }}>
                      {t("theme.resetShort")}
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
                      key={c.value}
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
                        {themeColorName(c, locale)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text
                style={[
                  styles.sectionTitle,
                  { color: palette.textSecondary, marginTop: 16, marginBottom: 8 },
                ]}
              >
                {t("theme.photos")}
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
                        {themePresetName(preset, locale)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </ScrollView>
          ) : mode === "group" ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.subListBody}
            >
              {currentGroupId ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.menuRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => {
                    onMoveToGroup?.(undefined);
                    closeAll();
                  }}
                >
                  <FolderMinus size={20} color={palette.textSecondary} />
                  <Text style={[styles.menuRowText, { color: palette.text, flex: 1 }]}>
                    {t("list.removeFromGroup")}
                  </Text>
                </Pressable>
              ) : null}
              {groups.map((g) => {
                const selected = g.id === currentGroupId;
                return (
                  <Pressable
                    key={g.id}
                    style={({ pressed }) => [
                      styles.menuRow,
                      pressed && { backgroundColor: palette.bgGrouped },
                    ]}
                    onPress={() => {
                      onMoveToGroup?.(g.id);
                      closeAll();
                    }}
                  >
                    <Folder size={20} color={palette.accent} />
                    <Text
                      style={[styles.menuRowText, { color: palette.text, flex: 1 }]}
                    >
                      {g.name}
                    </Text>
                    {selected ? (
                      <Check size={19} color={palette.accent} strokeWidth={2.5} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.subListBody}
            >
              {canManageList ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.menuRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={openRename}
                >
                  <Edit3 size={20} color={palette.textSecondary} />
                  <Text style={[styles.menuRowText, { color: palette.text, flex: 1 }]}>
                    {t("list.rename")}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                style={({ pressed }) => [
                  styles.menuRow,
                  pressed && { backgroundColor: palette.bgGrouped },
                ]}
                onPress={() => setMode("sort")}
              >
                <ArrowUpDown size={20} color={palette.textSecondary} />
                <Text style={[styles.menuRowText, { color: palette.text, flex: 1 }]}>
                  {t("sort.label")}
                </Text>
                <Text style={[styles.menuRowValue, { color: palette.textMuted }]}>
                  {currentSortLabel}
                </Text>
                <ChevronRight size={18} color={palette.textMuted} />
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.menuRow,
                  pressed && { backgroundColor: palette.bgGrouped },
                ]}
                onPress={() => setMode("theme")}
              >
                <Palette size={20} color={palette.textSecondary} />
                <Text style={[styles.menuRowText, { color: palette.text, flex: 1 }]}>
                  {t("theme.change")}
                </Text>
                <ChevronRight size={18} color={palette.textMuted} />
              </Pressable>

              {canManageList && groups.length > 0 && onMoveToGroup ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.menuRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => setMode("group")}
                >
                  <Folder size={20} color={palette.textSecondary} />
                  <Text style={[styles.menuRowText, { color: palette.text, flex: 1 }]}>
                    {t("list.moveToGroup")}
                  </Text>
                  {currentGroupName ? (
                    <Text
                      style={[styles.menuRowValue, { color: palette.textMuted }]}
                      numberOfLines={1}
                    >
                      {currentGroupName}
                    </Text>
                  ) : null}
                  <ChevronRight size={18} color={palette.textMuted} />
                </Pressable>
              ) : null}

              {canManageList ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.menuRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={confirmDelete}
                >
                  <Trash2 size={20} color={palette.danger} />
                  <Text style={[styles.menuRowText, { color: palette.danger, flex: 1 }]}>
                    {t("list.delete")}
                  </Text>
                </Pressable>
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
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 10,
    maxHeight: "75%",
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerLeft: {
    width: 48,
    alignItems: "flex-start",
  },
  headerRight: {
    width: 48,
    alignItems: "flex-end",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  subListBody: {
    paddingBottom: 8,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  menuRowText: {
    fontSize: 16.5,
  },
  menuRowValue: {
    fontSize: 14.5,
    maxWidth: 110,
  },
  themeBody: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: "600",
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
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
    borderRadius: 8,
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
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  renameInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
  },
});
