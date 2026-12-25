import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Edit3,
  Folder,
  FolderMinus,
  ImagePlus,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react-native";
import {
  DEFAULT_LIST_ID,
  LIST_ACCENT_COLORS,
  THEME_COLORS,
  THEME_PRESETS,
  createLogger,
  formatLogError,
  getSortOptions,
  isCustomThemeColor,
  isLightThemeColor,
  normalizeHexColor,
  parseGradientStops,
  themeColorName,
  themePresetName,
  type ListTheme,
  type SortKey,
  type TaskGroup,
  type ThemeImage,
} from "@macrohard-todo/core";
import {
  mobileAdapter,
  resolveAttachmentUri,
  setPendingAttachmentMeta,
} from "../adapter/mobileAdapter";
import { useI18n } from "../hooks/useI18n";
import { PRESET_BACKGROUNDS } from "../theme/backgrounds";
import { usePalette } from "../theme/colors";
import { MobileColorPicker } from "./MobileColorPicker";
import { NameCard } from "./NameCard";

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
  initialMode?: SubMode;
  onSelectSort: (sort: SortKey) => void;
  onSelectTheme: (theme: ListTheme | undefined) => void;
  onRenameList?: (name: string) => void;
  onMoveToGroup?: (groupId: string | undefined) => void;
  onDeleteList?: () => void;
}

type SubMode =
  | "main"
  | "rename"
  | "sort"
  | "theme"
  | "accent"
  | "customize"
  | "group";
type CustomizeTab = "color" | "image";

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
  initialMode = "main",
  onSelectSort,
  onSelectTheme,
  onRenameList,
  onMoveToGroup,
  onDeleteList,
}: ViewMenuSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const palette = usePalette();
  const { locale, t } = useI18n();
  const [mode, setMode] = useState<SubMode>(initialMode);
  const [customizeTab, setCustomizeTab] = useState<CustomizeTab>("color");
  const [draftName, setDraftName] = useState(title);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  /** undefined = 未修改当前背景图；null = 准备移除背景图；ThemeImage = 准备应用的新图 */
  const [stagedImage, setStagedImage] = useState<ThemeImage | null | undefined>(
    undefined,
  );
  const [customHexDraft, setCustomHexDraft] = useState("#2564cf");
  const [customHexError, setCustomHexError] = useState<string | null>(null);
  const [draggingColorPicker, setDraggingColorPicker] = useState(false);

  useEffect(() => {
    if (visible) {
      setMode(initialMode);
      setCustomizeTab("color");
      setCustomHexError(null);
      setUploadError(null);
      setStagedImage(undefined);
      setDraggingColorPicker(false);
    }
  }, [visible, initialMode]);

  const activeCustomHex = isCustomThemeColor(currentTheme?.color)
    ? normalizeHexColor(currentTheme?.color?.match(/#[0-9a-fA-F]{6}/)?.[0] ?? "")
    : undefined;

  const activeAccentOption = currentTheme?.accent
    ? LIST_ACCENT_COLORS.find(
        (opt) => opt.hex.toLowerCase() === currentTheme.accent?.toLowerCase(),
      )
    : undefined;

  const displayedCustomImage =
    stagedImage === undefined ? currentTheme?.image : stagedImage;

  const openCustomize = (tab: CustomizeTab) => {
    const seed =
      activeCustomHex ??
      currentTheme?.color?.match(/#[0-9a-fA-F]{6}/g)?.slice(-1)[0] ??
      "#2564cf";
    setCustomHexDraft(seed);
    setCustomHexError(null);
    setUploadError(null);
    setStagedImage(undefined);
    setDraggingColorPicker(false);
    setCustomizeTab(tab);
    setMode("customize");
  };

  const commitCustomize = () => {
    if (customizeTab === "color") {
      const normalized = normalizeHexColor(customHexDraft);
      if (!normalized) {
        setCustomHexError(t("theme.customColorInvalid"));
        return;
      }
      applyThemePreservingEmoji({ color: normalized });
      setCustomHexError(null);
      setMode("theme");
      return;
    }

    if (stagedImage === null) {
      applyThemePreservingEmoji(undefined);
      setStagedImage(undefined);
      setMode("theme");
      return;
    }
    if (stagedImage) {
      applyThemePreservingEmoji({ image: stagedImage });
      setStagedImage(undefined);
      setMode("theme");
      return;
    }
    if (currentTheme?.image) {
      setMode("theme");
    }
  };

  const applyCustomizeDisabled =
    customizeTab === "image" &&
    (uploadingImage || (stagedImage === undefined && !currentTheme?.image));

  const applyThemePreservingEmoji = (
    next: Omit<ListTheme, "emoji" | "accent"> | undefined,
  ) => {
    const emoji = currentTheme?.emoji;
    const accent = currentTheme?.accent;
    const merged: ListTheme = {
      ...(next ?? {}),
      ...(emoji ? { emoji } : {}),
      ...(accent ? { accent } : {}),
    };
    const hasAny = Boolean(
      merged.preset || merged.image || merged.color || merged.emoji || merged.accent,
    );
    onSelectTheme(hasAny ? merged : undefined);
  };

  const applyListAccent = (nextAccent: string | undefined) => {
    const merged: ListTheme = {
      ...(currentTheme ?? {}),
      accent: nextAccent,
    };
    if (!nextAccent) delete merged.accent;
    const hasAny = Boolean(
      merged.preset || merged.image || merged.color || merged.emoji || merged.accent,
    );
    onSelectTheme(hasAny ? merged : undefined);
  };

  const handlePickCustomBackground = async () => {
    if (uploadingImage) return;
    setUploadError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(t("task.libraryPermTitle"), t("task.libraryPermBody"));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.9,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setUploadingImage(true);
      setPendingAttachmentMeta(asset.uri, asset.fileName, asset.mimeType);
      const info = await mobileAdapter.attachmentAdd(asset.uri);
      setStagedImage({
        relPath: info.relPath,
        mime: info.mime,
        name: info.name,
        size: info.size,
      });
      if (info.size > 12 * 1024 * 1024) {
        setUploadError(t("theme.largeImageWarn"));
      }
    } catch (err) {
      createLogger("mobile.theme").warn("Pick custom theme background failed", {
        error: formatLogError(err),
      });
      setUploadError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploadingImage(false);
    }
  };

  const hasVisualTheme = Boolean(
    currentTheme?.color || currentTheme?.preset || currentTheme?.image,
  );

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
    mode === "sort"
      ? t("sort.label")
      : mode === "theme"
        ? t("theme.change")
        : mode === "accent"
          ? t("theme.listAccent")
          : mode === "customize"
            ? t("theme.customizeTitle")
            : mode === "group"
              ? t("list.moveToGroup")
              : t("list.options");

  if (!visible) return null;

  if (mode === "rename") {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeAll}
      >
        <Pressable
          style={[styles.backdrop, styles.backdropCentered]}
          onPress={closeAll}
        >
          <NameCard
            title={t("list.rename")}
            value={draftName}
            onChangeText={setDraftName}
            placeholder={t("list.renamePlaceholder")}
            cancelLabel={t("common.cancel")}
            confirmLabel={t("common.save")}
            onSubmit={commitRename}
            onCancel={() => setMode("main")}
          />
        </Pressable>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={closeAll}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.kavWrap}>
        <Pressable style={styles.backdrop} onPress={closeAll}>
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: palette.card,
                paddingBottom: insets.bottom + 24,
                maxHeight: Math.round(windowHeight * 0.78),
              },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <View style={styles.headerRow}>
              {mode === "customize" ? (
                <Pressable
                  style={styles.headerLeft}
                  onPress={() => setMode("theme")}
                  hitSlop={10}
                >
                  <ChevronLeft size={22} color={palette.accent} />
                </Pressable>
              ) : mode !== "main" && initialMode === "main" ? (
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
              {mode === "customize" ? (
                <Pressable
                  style={styles.headerRight}
                  disabled={applyCustomizeDisabled}
                  onPress={commitCustomize}
                  hitSlop={10}
                >
                  <Text
                    style={{
                      color: palette.accent,
                      fontSize: 16,
                      fontWeight: "600",
                      opacity: applyCustomizeDisabled ? 0.4 : 1,
                    }}
                  >
                    {t("theme.customColorApply")}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.headerRight}
                  onPress={closeAll}
                  hitSlop={10}
                >
                  <Text
                    style={{
                      color: palette.accent,
                      fontSize: 16,
                      fontWeight: "600",
                    }}
                  >
                    {t("common.done")}
                  </Text>
                </Pressable>
              )}
            </View>

          {mode === "sort" ? (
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
          ) : mode === "accent" ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.themeBody}
            >
              {/* 对齐 PC 端纯色块网格与反冗余小字原则：移动端无“侧栏”概念，不展示额外说明文案 */}
              <View style={styles.accentGrid}>
                <Pressable
                  style={[
                    styles.accentTile,
                    styles.accentTileNone,
                    {
                      backgroundColor: palette.bgGrouped,
                      borderColor: !currentTheme?.accent
                        ? palette.accent
                        : palette.border,
                      borderStyle: !currentTheme?.accent ? "solid" : "dashed",
                      borderWidth: !currentTheme?.accent ? 2 : 1,
                    },
                  ]}
                  onPress={() => applyListAccent(undefined)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: !currentTheme?.accent }}
                >
                  <Text
                    style={[
                      styles.accentNoneText,
                      {
                        color: !currentTheme?.accent
                          ? palette.accent
                          : palette.textSecondary,
                      },
                    ]}
                  >
                    {t("theme.listAccentAuto")}
                  </Text>
                </Pressable>
                {LIST_ACCENT_COLORS.map((opt) => {
                  const selected =
                    currentTheme?.accent?.toLowerCase() ===
                    opt.hex.toLowerCase();
                  return (
                    <Pressable
                      key={opt.id}
                      style={[
                        styles.accentTile,
                        { backgroundColor: opt.hex },
                        selected && {
                          borderWidth: 2,
                          borderColor: palette.accent,
                        },
                      ]}
                      onPress={() =>
                        applyListAccent(selected ? undefined : opt.hex)
                      }
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={t(opt.labelKey)}
                    >
                      {selected ? (
                        <Check size={14} color="#ffffff" strokeWidth={3} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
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
                {hasVisualTheme ? (
                  <Pressable
                    style={styles.resetBtn}
                    onPress={() => applyThemePreservingEmoji(undefined)}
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
                {activeCustomHex ? (
                  <Pressable
                    key="custom-color"
                    style={styles.swatchItemWide}
                    onPress={() => openCustomize("color")}
                    accessibilityLabel={t("theme.customColor")}
                  >
                    <LinearGradient
                      colors={
                        parseGradientStops(activeCustomHex) ?? [
                          activeCustomHex,
                          activeCustomHex,
                        ]
                      }
                      style={[
                        styles.colorCircle,
                        { borderWidth: 2.5, borderColor: palette.accent },
                      ]}
                    >
                      <Check
                        size={16}
                        color={
                          isLightThemeColor(activeCustomHex)
                            ? "#1c1c1e"
                            : "#ffffff"
                        }
                        strokeWidth={3}
                      />
                    </LinearGradient>
                    <Text
                      style={[styles.swatchLabel, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {activeCustomHex.toUpperCase()}
                    </Text>
                  </Pressable>
                ) : null}
                {THEME_COLORS.map((c) => {
                  const stops = parseGradientStops(c.value) ?? ["#5f7dc6", "#7d97dd"];
                  const selected = currentTheme?.color === c.value;
                  return (
                    <Pressable
                      key={c.value}
                      style={styles.swatchItem}
                      onPress={() =>
                        applyThemePreservingEmoji({ color: c.value })
                      }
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
                {currentTheme?.image ? (
                  <Pressable
                    style={styles.wallItem}
                    onPress={() => openCustomize("image")}
                    accessibilityLabel={t("theme.customImage")}
                  >
                    <View
                      style={[
                        styles.wallThumbWrap,
                        {
                          borderColor: palette.accent,
                          borderWidth: 2.5,
                        },
                      ]}
                    >
                      <Image
                        source={{
                          uri: resolveAttachmentUri(currentTheme.image.relPath),
                        }}
                        style={styles.wallThumb}
                        resizeMode="cover"
                      />
                      <Pressable
                        style={styles.wallRemoveBtn}
                        hitSlop={6}
                        onPress={(e) => {
                          e.stopPropagation();
                          applyThemePreservingEmoji(undefined);
                        }}
                        accessibilityLabel={t("theme.deleteBackground")}
                      >
                        <X size={12} color="#ffffff" strokeWidth={3} />
                      </Pressable>
                    </View>
                    <Text
                      style={[styles.swatchLabel, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {t("theme.customImage")}
                    </Text>
                  </Pressable>
                ) : null}

                {THEME_PRESETS.map((preset) => {
                  const selected = currentTheme?.preset === preset.id;
                  const src = PRESET_BACKGROUNDS[preset.id];
                  return (
                    <Pressable
                      key={preset.id}
                      style={styles.wallItem}
                      onPress={() =>
                        applyThemePreservingEmoji({ preset: preset.id })
                      }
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

              <Pressable
                style={({ pressed }) => [
                  styles.customizeEntry,
                  {
                    backgroundColor: palette.bgGrouped,
                    borderColor: palette.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
                onPress={() =>
                  openCustomize(currentTheme?.image ? "image" : "color")
                }
              >
                <View
                  style={[
                    styles.customizeEntryIcon,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <Plus size={18} color={palette.accent} />
                </View>
                <Text
                  style={[styles.customizeEntryTitle, { color: palette.text }]}
                  numberOfLines={1}
                >
                  {t("theme.customizeTitle")}
                </Text>
                {activeCustomHex ? (
                  <View
                    style={[
                      styles.menuAccentDot,
                      { backgroundColor: activeCustomHex, borderColor: palette.border },
                    ]}
                  />
                ) : null}
                <ChevronRight size={18} color={palette.textMuted} />
              </Pressable>
            </ScrollView>
          ) : mode === "customize" ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              scrollEnabled={!draggingColorPicker}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.themeBody}
            >
              <View
                style={[
                  styles.segmented,
                  { backgroundColor: palette.bgGrouped },
                ]}
                accessibilityRole="tablist"
              >
                <Pressable
                  style={[
                    styles.segmentedItem,
                    customizeTab === "color" && [
                      styles.segmentedItemActive,
                      { backgroundColor: palette.card },
                    ],
                  ]}
                  onPress={() => setCustomizeTab("color")}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: customizeTab === "color" }}
                >
                  <Text
                    style={[
                      styles.segmentedText,
                      {
                        color:
                          customizeTab === "color"
                            ? palette.text
                            : palette.textSecondary,
                        fontWeight: customizeTab === "color" ? "600" : "500",
                      },
                    ]}
                  >
                    {t("theme.customColor")}
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.segmentedItem,
                    customizeTab === "image" && [
                      styles.segmentedItemActive,
                      { backgroundColor: palette.card },
                    ],
                  ]}
                  onPress={() => setCustomizeTab("image")}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: customizeTab === "image" }}
                >
                  <Text
                    style={[
                      styles.segmentedText,
                      {
                        color:
                          customizeTab === "image"
                            ? palette.text
                            : palette.textSecondary,
                        fontWeight: customizeTab === "image" ? "600" : "500",
                      },
                    ]}
                  >
                    {t("theme.customImage")}
                  </Text>
                </Pressable>
              </View>

              {customizeTab === "color" ? (
                <MobileColorPicker
                  value={customHexDraft}
                  error={customHexError}
                  onChange={(next) => {
                    setCustomHexDraft(next);
                    setCustomHexError(null);
                  }}
                  onDragChange={setDraggingColorPicker}
                />
              ) : (
                <View style={styles.customImagePanel}>
                  {displayedCustomImage ? (
                    <View
                      style={[
                        styles.customImageCard,
                        {
                          backgroundColor: palette.bgGrouped,
                          borderColor: palette.border,
                        },
                      ]}
                    >
                      <Image
                        source={{
                          uri: resolveAttachmentUri(displayedCustomImage.relPath),
                        }}
                        style={styles.customImagePreview}
                        resizeMode="cover"
                      />
                      <View style={styles.customImageFooter}>
                        <Text
                          style={[
                            styles.customImageName,
                            { color: palette.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {displayedCustomImage.name}
                        </Text>
                        <View style={styles.customImageActions}>
                          <Pressable
                            style={[
                              styles.customImageBtn,
                              {
                                backgroundColor: palette.card,
                                borderColor: palette.border,
                              },
                            ]}
                            disabled={uploadingImage}
                            onPress={() => void handlePickCustomBackground()}
                          >
                            <Upload size={14} color={palette.text} />
                            <Text
                              style={[
                                styles.customImageBtnText,
                                { color: palette.text },
                              ]}
                            >
                              {t("theme.replaceImage")}
                            </Text>
                          </Pressable>
                          <Pressable
                            style={[
                              styles.customImageBtn,
                              {
                                backgroundColor: palette.card,
                                borderColor: palette.border,
                              },
                            ]}
                            disabled={uploadingImage}
                            onPress={() => {
                              setStagedImage(null);
                              setUploadError(null);
                            }}
                          >
                            <Trash2 size={14} color={palette.danger} />
                            <Text
                              style={[
                                styles.customImageBtnText,
                                { color: palette.danger },
                              ]}
                            >
                              {t("theme.deleteBackground")}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      style={[
                        styles.customImageDrop,
                        {
                          backgroundColor: palette.bgGrouped,
                          borderColor: palette.border,
                        },
                      ]}
                      disabled={uploadingImage}
                      onPress={() => void handlePickCustomBackground()}
                    >
                      {uploadingImage ? (
                        <ActivityIndicator size="small" color={palette.accent} />
                      ) : (
                        <ImagePlus size={28} color={palette.accent} />
                      )}
                      <Text
                        style={[
                          styles.customImageDropText,
                          { color: palette.textSecondary },
                        ]}
                      >
                        {t("theme.pickImage")}
                      </Text>
                    </Pressable>
                  )}
                  {uploadError ? (
                    <Text style={[styles.uploadErrorText, { color: palette.danger }]}>
                      {uploadError}
                    </Text>
                  ) : null}
                </View>
              )}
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

              {listId ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.menuRow,
                    pressed && { backgroundColor: palette.bgGrouped },
                  ]}
                  onPress={() => setMode("accent")}
                >
                  <CircleDot size={20} color={palette.textSecondary} />
                  <Text
                    style={[styles.menuRowText, { color: palette.text, flex: 1 }]}
                  >
                    {t("theme.listAccent")}
                  </Text>
                  <View style={styles.menuRowAccentWrap}>
                    {currentTheme?.accent ? (
                      <View
                        style={[
                          styles.menuAccentDot,
                          {
                            backgroundColor: currentTheme.accent,
                            borderColor: palette.border,
                          },
                        ]}
                      />
                    ) : null}
                    <Text
                      style={[styles.menuRowValue, { color: palette.textMuted }]}
                      numberOfLines={1}
                    >
                      {activeAccentOption
                        ? t(activeAccentOption.labelKey)
                        : currentTheme?.accent
                          ? currentTheme.accent.toUpperCase()
                          : t("theme.listAccentAuto")}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={palette.textMuted} />
                </Pressable>
              ) : null}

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
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  kavWrap: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  backdropCentered: {
    justifyContent: "center",
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 10,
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
  accentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  accentTile: {
    width: "18%",
    height: 30,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  accentTileNone: {
    paddingHorizontal: 4,
  },
  accentNoneText: {
    fontSize: 12,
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
  swatchItemWide: {
    alignItems: "center",
    minWidth: 62,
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
  wallRemoveBtn: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    alignItems: "center",
    justifyContent: "center",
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
  menuRowAccentWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  menuAccentDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  customizeEntry: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  customizeEntryIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  customizeEntryTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  segmented: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 10,
    marginBottom: 16,
  },
  segmentedItem: {
    width: "50%",
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentedItemActive: {
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentedText: {
    fontSize: 14,
  },
  customImagePanel: {
    gap: 12,
  },
  customImageCard: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  customImagePreview: {
    width: "100%",
    height: 164,
  },
  customImageFooter: {
    padding: 12,
    gap: 10,
  },
  customImageName: {
    fontSize: 13,
  },
  customImageActions: {
    flexDirection: "row",
    gap: 10,
  },
  customImageBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 38,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  customImageBtnText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  customImageDrop: {
    height: 156,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  customImageDropText: {
    fontSize: 14.5,
    fontWeight: "500",
  },
  uploadErrorText: {
    fontSize: 12.5,
  },
});
