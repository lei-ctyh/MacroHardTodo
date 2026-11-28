import { useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  FolderPlus,
  Home,
  Infinity as InfinityIcon,
  ListTodo,
  Plus,
  RefreshCw,
  Search,
  Star,
  Sun,
} from "lucide-react-native";
import {
  DEFAULT_LIST_ID,
  UNGROUPED_SECTION_KEY,
  activeGroups,
  activeLists,
  activeTasks,
  isSmartViewVisible,
  listSections,
  profileDisplay,
  smartCounts,
  splitLeadingEmoji,
  type SmartViewId,
  type ToggleableSmartViewId,
} from "@macrohard-todo/core";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

const SMART_ITEMS: {
  id: SmartViewId;
  label: string;
  color: string;
  toggleable?: ToggleableSmartViewId;
}[] = [
  { id: "myday", label: "我的一天", color: "#d9534f" },
  { id: "important", label: "重要", color: "#c239b3", toggleable: "important" },
  { id: "planned", label: "计划内", color: "#0f766e", toggleable: "planned" },
  { id: "all", label: "全部", color: "#4f46e5", toggleable: "all" },
  { id: "completed", label: "已完成", color: "#64748b", toggleable: "completed" },
];

function SmartIcon({ id, color }: { id: SmartViewId; color: string }) {
  switch (id) {
    case "myday":
      return <Sun size={21} color={color} />;
    case "important":
      return <Star size={21} color={color} />;
    case "planned":
      return <Calendar size={21} color={color} />;
    case "all":
      return <InfinityIcon size={21} color={color} />;
    case "completed":
      return <CheckCircle2 size={21} color={color} />;
  }
}

export default function ListsHomeScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const db = useMobileStore((s) => s.db);
  const sync = useMobileStore((s) => s.sync);
  const syncNow = useMobileStore((s) => s.syncNow);
  const addList = useMobileStore((s) => s.addList);
  const renameList = useMobileStore((s) => s.renameList);
  const deleteList = useMobileStore((s) => s.deleteList);
  const addGroup = useMobileStore((s) => s.addGroup);
  const renameGroup = useMobileStore((s) => s.renameGroup);
  const deleteGroup = useMobileStore((s) => s.deleteGroup);
  const toggleGroupCollapsed = useMobileStore((s) => s.toggleGroupCollapsed);

  const [createKind, setCreateKind] = useState<"list" | "group" | null>(null);
  const [draftName, setDraftName] = useState("");
  const [editingTarget, setEditingTarget] = useState<{
    kind: "list" | "group";
    id: string;
    name: string;
  } | null>(null);

  const profile = useMemo(() => profileDisplay(db.settings), [db.settings]);
  const counts = useMemo(() => smartCounts(db), [db]);

  const listTaskCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of activeTasks(db)) {
      if (!t.completed) map.set(t.listId, (map.get(t.listId) ?? 0) + 1);
    }
    return map;
  }, [db]);

  const defaultList = useMemo(
    () => activeLists(db).find((l) => l.id === DEFAULT_LIST_ID),
    [db],
  );
  const customLists = useMemo(
    () => activeLists(db).filter((l) => l.id !== DEFAULT_LIST_ID),
    [db],
  );
  const groups = useMemo(() => activeGroups(db), [db]);
  const listMap = useMemo(
    () => new Map(customLists.map((l) => [l.id, l])),
    [customLists],
  );
  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups],
  );
  const sections = useMemo(
    () => listSections(customLists, groups),
    [customLists, groups],
  );
  const collapsed = useMemo(
    () => new Set(db.settings.collapsedGroups ?? []),
    [db.settings.collapsedGroups],
  );

  const handleCreateSubmit = () => {
    const trimmed = draftName.trim();
    if (!trimmed) return;
    if (editingTarget) {
      if (editingTarget.kind === "list") {
        renameList(editingTarget.id, trimmed);
      } else {
        renameGroup(editingTarget.id, trimmed);
      }
      setEditingTarget(null);
      setDraftName("");
      return;
    }
    if (createKind === "list") {
      const id = addList(trimmed);
      setCreateKind(null);
      setDraftName("");
      if (id) router.push(`/list/list:${id}`);
    } else if (createKind === "group") {
      addGroup(trimmed);
      setCreateKind(null);
      setDraftName("");
    }
  };

  const openManageItem = (kind: "list" | "group", id: string, name: string) => {
    Alert.alert(name, kind === "list" ? "清单操作" : "分组操作", [
      {
        text: "重命名",
        onPress: () => {
          setDraftName(name);
          setEditingTarget({ kind, id, name });
        },
      },
      {
        text: "删除",
        style: "destructive",
        onPress: () => {
          const msg =
            kind === "list"
              ? `将删除清单“${name}”，其中任务会自动移动到默认「任务」清单。`
              : `将删除分组“${name}”，分组下的清单会保留并移回未分组区域。`;
          Alert.alert(kind === "list" ? "删除清单" : "删除分组", msg, [
            { text: "取消", style: "cancel" },
            {
              text: "删除",
              style: "destructive",
              onPress: () =>
                kind === "list" ? deleteList(id) : deleteGroup(id),
            },
          ]);
        },
      },
      { text: "取消", style: "cancel" },
    ]);
  };

  const handleRefresh = () => {
    if (!db.settings.webdavUrl || !db.settings.webdavUser) {
      Alert.alert("尚未配置同步", "可在设置中配置 WebDAV 同步与加密。", [
        { text: "取消", style: "cancel" },
        { text: "去配置", onPress: () => router.push("/sync") },
      ]);
      return;
    }
    void syncNow();
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: palette.bg, paddingTop: insets.top },
      ]}
    >
      {/* 顶部用户栏 + 搜索 */}
      <View style={styles.topBar}>
        <Pressable
          style={styles.profileBtn}
          onPress={() => router.push("/settings")}
          accessibilityLabel="打开设置"
        >
          <View style={[styles.avatar, { backgroundColor: palette.accent }]}>
            <Text style={styles.avatarText}>
              {profile.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={[styles.profileName, { color: palette.text }]}>
              {profile.name}
            </Text>
            {sync.running ? (
              <Text style={[styles.syncHint, { color: palette.accent }]}>
                正在同步…
              </Text>
            ) : sync.error ? (
              <Pressable onPress={() => router.push("/sync")} hitSlop={6}>
                <Text style={[styles.syncHint, { color: palette.danger }]}>
                  同步异常，点击查看
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.topActions}>
          <Pressable
            style={styles.searchBtn}
            onPress={() => {
              if (!db.settings.webdavUrl || !db.settings.webdavUser) {
                router.push("/sync");
              } else if (!sync.running) {
                void syncNow();
              }
            }}
            onLongPress={() => router.push("/sync")}
            hitSlop={10}
            accessibilityLabel="同步或配置 WebDAV"
          >
            {db.settings.webdavUrl && db.settings.webdavUser ? (
              <RefreshCw
                size={20}
                color={sync.error ? palette.danger : palette.accent}
              />
            ) : (
              <Cloud size={21} color={palette.textSecondary} />
            )}
          </Pressable>

          <Pressable
            style={styles.searchBtn}
            onPress={() => router.push("/search")}
            hitSlop={10}
            accessibilityLabel="搜索任务"
          >
            <Search size={22} color={palette.accent} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={sync.running} onRefresh={handleRefresh} />
        }
      >
        {/* 智能列表 */}
        {SMART_ITEMS.filter((item) =>
          item.toggleable ? isSmartViewVisible(db, item.toggleable, counts) : true,
        ).map((item) => {
          const count = counts[item.id] ?? 0;
          return (
            <Pressable
              key={item.id}
              style={styles.navRow}
              onPress={() => router.push(`/list/smart:${item.id}`)}
            >
              <View style={styles.navLeft}>
                <SmartIcon id={item.id} color={item.color} />
                <Text style={[styles.navLabel, { color: palette.text }]}>
                  {item.label}
                </Text>
              </View>
              {count > 0 ? (
                <Text style={[styles.countText, { color: palette.textMuted }]}>
                  {count}
                </Text>
              ) : null}
            </Pressable>
          );
        })}

        {/* 固定默认「任务」清单 */}
        {defaultList ? (
          <Pressable
            style={styles.navRow}
            onPress={() => router.push(`/list/list:${defaultList.id}`)}
          >
            <View style={styles.navLeft}>
              <Home size={21} color="#4f6bed" />
              <Text style={[styles.navLabel, { color: palette.text }]}>
                {defaultList.name}
              </Text>
            </View>
            {(listTaskCounts.get(defaultList.id) ?? 0) > 0 ? (
              <Text style={[styles.countText, { color: palette.textMuted }]}>
                {listTaskCounts.get(defaultList.id)}
              </Text>
            ) : null}
          </Pressable>
        ) : null}

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        {/* 自定义清单与分组 */}
        {sections.map((section) => {
          if (section.key === UNGROUPED_SECTION_KEY) {
            return section.ids.map((listId) => {
              const list = listMap.get(listId);
              if (!list) return null;
              const { emoji, text } = splitLeadingEmoji(list.name);
              const count = listTaskCounts.get(list.id) ?? 0;
              return (
                <Pressable
                  key={list.id}
                  style={styles.navRow}
                  onPress={() => router.push(`/list/list:${list.id}`)}
                  onLongPress={() => openManageItem("list", list.id, list.name)}
                >
                  <View style={styles.navLeft}>
                    {emoji ? (
                      <Text style={styles.listEmoji}>{emoji}</Text>
                    ) : (
                      <ListTodo size={20} color={palette.accent} />
                    )}
                    <Text style={[styles.navLabel, { color: palette.text }]}>
                      {text || list.name}
                    </Text>
                  </View>
                  {count > 0 ? (
                    <Text style={[styles.countText, { color: palette.textMuted }]}>
                      {count}
                    </Text>
                  ) : null}
                </Pressable>
              );
            });
          }

          const group = section.groupId ? groupMap.get(section.groupId) : undefined;
          if (!group) return null;
          const isCollapsed = collapsed.has(group.id);
          return (
            <View key={group.id}>
              <Pressable
                style={styles.navRow}
                onPress={() => toggleGroupCollapsed(group.id)}
                onLongPress={() => openManageItem("group", group.id, group.name)}
              >
                <View style={styles.navLeft}>
                  {isCollapsed ? (
                    <ChevronRight size={19} color={palette.textSecondary} />
                  ) : (
                    <ChevronDown size={19} color={palette.textSecondary} />
                  )}
                  <Text
                    style={[
                      styles.navLabel,
                      { color: palette.text, fontWeight: "600" },
                    ]}
                  >
                    {group.name}
                  </Text>
                </View>
              </Pressable>
              {!isCollapsed
                ? section.ids.map((listId) => {
                    const list = listMap.get(listId);
                    if (!list) return null;
                    const { emoji, text } = splitLeadingEmoji(list.name);
                    const count = listTaskCounts.get(list.id) ?? 0;
                    return (
                      <Pressable
                        key={list.id}
                        style={[styles.navRow, styles.nestedRow]}
                        onPress={() => router.push(`/list/list:${list.id}`)}
                        onLongPress={() => openManageItem("list", list.id, list.name)}
                      >
                        <View style={styles.navLeft}>
                          {emoji ? (
                            <Text style={styles.listEmoji}>{emoji}</Text>
                          ) : (
                            <ListTodo size={19} color={palette.accent} />
                          )}
                          <Text style={[styles.navLabel, { color: palette.text }]}>
                            {text || list.name}
                          </Text>
                        </View>
                        {count > 0 ? (
                          <Text
                            style={[styles.countText, { color: palette.textMuted }]}
                          >
                            {count}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })
                : null}
            </View>
          );
        })}
      </ScrollView>

      {/* 固定底部操作栏：+ 新建列表 | 新建分组 */}
      <View
        style={[
          styles.bottomBar,
          {
            borderTopColor: palette.border,
            backgroundColor: palette.bg,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <Pressable
          style={styles.newListBtn}
          onPress={() => {
            setDraftName("");
            setCreateKind("list");
          }}
        >
          <Plus size={22} color={palette.accent} />
          <Text style={[styles.newListText, { color: palette.accent }]}>
            新建列表
          </Text>
        </Pressable>

        <Pressable
          style={styles.newGroupBtn}
          onPress={() => {
            setDraftName("");
            setCreateKind("group");
          }}
          hitSlop={10}
          accessibilityLabel="新建分组"
        >
          <FolderPlus size={22} color={palette.accent} />
        </Pressable>
      </View>

      {/* 新建 / 重命名 列表或分组弹窗 */}
      <Modal
        visible={createKind !== null || editingTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setCreateKind(null);
          setEditingTarget(null);
        }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => {
            setCreateKind(null);
            setEditingTarget(null);
          }}
        >
          <Pressable
            style={[styles.modalCard, { backgroundColor: palette.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalTitle, { color: palette.text }]}>
              {editingTarget
                ? editingTarget.kind === "group"
                  ? "重命名分组"
                  : "重命名列表"
                : createKind === "group"
                  ? "新建分组"
                  : "新建列表"}
            </Text>
            <TextInput
              autoFocus
              value={draftName}
              onChangeText={setDraftName}
              placeholder={
                (editingTarget?.kind ?? createKind) === "group"
                  ? "输入分组名称"
                  : "输入列表名称（支持前置 Emoji）"
              }
              placeholderTextColor={palette.textMuted}
              onSubmitEditing={handleCreateSubmit}
              style={[
                styles.modalInput,
                { color: palette.text, borderColor: palette.border },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => {
                  setCreateKind(null);
                  setEditingTarget(null);
                }}
              >
                <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                  取消
                </Text>
              </Pressable>
              <Pressable onPress={handleCreateSubmit}>
                <Text
                  style={{
                    color: palette.accent,
                    fontSize: 15,
                    fontWeight: "600",
                  }}
                >
                  {editingTarget ? "保存" : "创建"}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  profileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
  },
  syncHint: {
    fontSize: 11.5,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  searchBtn: {
    padding: 4,
  },
  scroll: { flex: 1 },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  nestedRow: {
    paddingLeft: 42,
  },
  navLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  listEmoji: {
    fontSize: 20,
    width: 22,
    textAlign: "center",
  },
  navLabel: {
    fontSize: 16.5,
  },
  countText: {
    fontSize: 14,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 18,
    marginVertical: 8,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  newListBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  newListText: {
    fontSize: 16,
    fontWeight: "500",
  },
  newGroupBtn: {
    padding: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  modalCard: {
    borderRadius: 14,
    padding: 20,
    gap: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 20,
  },
});
