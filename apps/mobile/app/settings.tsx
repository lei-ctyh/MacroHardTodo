import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight } from "lucide-react-native";
import { formatTimestamp, profileDisplay } from "@macrohard-todo/core";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

const THEME_LABELS = {
  system: "跟随系统",
  light: "浅色",
  dark: "深色",
} as const;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const settings = useMobileStore((s) => s.db.settings);
  const updateSettings = useMobileStore((s) => s.updateSettings);

  const profile = useMemo(() => profileDisplay(settings), [settings]);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [subDraft, setSubDraft] = useState("");

  const openProfileEdit = () => {
    setNameDraft(settings.profileName ?? "");
    setSubDraft(settings.profileSubtitle ?? "");
    setProfileModalOpen(true);
  };

  const saveProfile = () => {
    updateSettings({
      profileName: nameDraft.trim() || undefined,
      profileSubtitle: subDraft.trim() || undefined,
    });
    setProfileModalOpen(false);
  };

  const cycleTheme = () => {
    const order: ("system" | "light" | "dark")[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    updateSettings({ theme: next });
  };

  const toggleWeekStart = () => {
    updateSettings({ weekStartsOn: settings.weekStartsOn === 1 ? 0 : 1 });
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bgGrouped }]}>
      {/* Modal 顶部栏：居中「设置」+ 右上「完成」 */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.card,
            borderBottomColor: palette.border,
            paddingTop: Math.max(insets.top, 14),
          },
        ]}
      >
        <View style={{ width: 48 }} />
        <Text style={[styles.headerTitle, { color: palette.text }]}>设置</Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={[styles.doneBtn, { color: palette.accent }]}>完成</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        {/* 顶部用户卡片（点击头像/名称可编辑本地资料） */}
        <View style={[styles.profileCard, { backgroundColor: palette.card }]}>
          <Pressable style={styles.profileTap} onPress={openProfileEdit}>
            <View style={[styles.avatar, { backgroundColor: palette.accent }]}>
              <Text style={styles.avatarText}>
                {profile.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <Text style={[styles.profileName, { color: palette.text }]}>
              {profile.name}
            </Text>
            <Text style={[styles.profileSub, { color: palette.textSecondary }]}>
              {profile.subtitle || "点击编辑个人资料"}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.manageBtn, { borderTopColor: palette.border }]}
            onPress={() => router.push("/sync")}
          >
            <Text style={[styles.manageText, { color: palette.accent }]}>
              WebDAV 同步
            </Text>
            <Text style={[styles.manageSub, { color: palette.textSecondary }]}>
              {settings.webdavUrl && settings.webdavUser
                ? settings.lastSyncAt
                  ? `已连接 · 上次同步 ${formatTimestamp(settings.lastSyncAt)}`
                  : `已连接 · ${settings.webdavUser}`
                : "未配置（支持坚果云 / Nextcloud / 群晖）"}
            </Text>
          </Pressable>
        </View>

        {/* 常规 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          常规
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.card }]}>
          <SwitchRow
            label="在顶部添加新任务"
            value={settings.addTasksOnTop}
            onValueChange={(v) => updateSettings({ addTasksOnTop: v })}
          />
          <SwitchRow
            label="将带有星标的任务移至顶部"
            value={settings.moveStarredToTop}
            onValueChange={(v) => updateSettings({ moveStarredToTop: v })}
          />
          <SwitchRow
            label="完成任务时触发提示反馈"
            value={settings.playCompletionSound}
            onValueChange={(v) => updateSettings({ playCompletionSound: v })}
          />
          <SwitchRow
            label="删除前确认"
            value={settings.confirmBeforeDelete}
            onValueChange={(v) => updateSettings({ confirmBeforeDelete: v })}
          />
          <SwitchRow
            label="“我的一天”自动显示今天截止任务"
            value={settings.showDueTodayInMyDay}
            onValueChange={(v) => updateSettings({ showDueTodayInMyDay: v })}
          />
          <Pressable
            style={[styles.linkRow, { borderBottomColor: palette.border }]}
            onPress={cycleTheme}
          >
            <Text style={[styles.rowLabel, { color: palette.text }]}>外观模式</Text>
            <View style={styles.rowRight}>
              <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                {THEME_LABELS[settings.theme]}
              </Text>
              <ChevronRight size={18} color={palette.textMuted} />
            </View>
          </Pressable>
          <Pressable
            style={[styles.linkRow, { borderBottomWidth: 0 }]}
            onPress={toggleWeekStart}
          >
            <Text style={[styles.rowLabel, { color: palette.text }]}>一周的开始</Text>
            <View style={styles.rowRight}>
              <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                {settings.weekStartsOn === 1 ? "周一" : "周日"}
              </Text>
              <ChevronRight size={18} color={palette.textMuted} />
            </View>
          </Pressable>
        </View>

        {/* 智能列表 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          智能列表
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.card }]}>
          <SwitchRow
            label="显示「重要」"
            value={settings.smartListVisibility.important}
            onValueChange={(v) =>
              updateSettings({
                smartListVisibility: { ...settings.smartListVisibility, important: v },
              })
            }
          />
          <SwitchRow
            label="显示「计划内」"
            value={settings.smartListVisibility.planned}
            onValueChange={(v) =>
              updateSettings({
                smartListVisibility: { ...settings.smartListVisibility, planned: v },
              })
            }
          />
          <SwitchRow
            label="显示「全部」"
            value={settings.smartListVisibility.all}
            onValueChange={(v) =>
              updateSettings({
                smartListVisibility: { ...settings.smartListVisibility, all: v },
              })
            }
          />
          <SwitchRow
            label="显示「已完成」"
            value={settings.smartListVisibility.completed}
            onValueChange={(v) =>
              updateSettings({
                smartListVisibility: { ...settings.smartListVisibility, completed: v },
              })
            }
          />
          <SwitchRow
            label="自动隐藏空的智能列表"
            value={settings.autoHideEmptySmartLists}
            onValueChange={(v) => updateSettings({ autoHideEmptySmartLists: v })}
            last
          />
        </View>
      </ScrollView>

      {/* 编辑本地个人资料弹窗 */}
      <Modal
        visible={profileModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setProfileModalOpen(false)}
        >
          <Pressable
            style={[styles.modalCard, { backgroundColor: palette.card }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalTitle, { color: palette.text }]}>
              编辑个人资料
            </Text>
            <TextInput
              autoFocus
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder="显示名称（留空默认 MacroHard Todo）"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.modalInput,
                { color: palette.text, borderColor: palette.border },
              ]}
            />
            <TextInput
              value={subDraft}
              onChangeText={setSubDraft}
              placeholder="副标题 / 签名（留空显示 WebDAV 账号）"
              placeholderTextColor={palette.textMuted}
              onSubmitEditing={saveProfile}
              style={[
                styles.modalInput,
                { color: palette.text, borderColor: palette.border },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setProfileModalOpen(false)}>
                <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                  取消
                </Text>
              </Pressable>
              <Pressable onPress={saveProfile}>
                <Text
                  style={{
                    color: palette.accent,
                    fontSize: 15,
                    fontWeight: "600",
                  }}
                >
                  保存
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function SwitchRow({
  label,
  value,
  onValueChange,
  last,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  last?: boolean;
}) {
  const palette = usePalette();
  return (
    <View
      style={[
        styles.switchRow,
        !last && {
          borderBottomColor: palette.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Text style={[styles.rowLabel, { color: palette.text }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: palette.accent }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  doneBtn: {
    fontSize: 16,
    fontWeight: "600",
    width: 48,
    textAlign: "right",
  },
  profileCard: {
    alignItems: "center",
    paddingTop: 22,
    marginBottom: 16,
  },
  profileTap: {
    alignItems: "center",
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "700",
  },
  profileName: {
    fontSize: 21,
    fontWeight: "600",
  },
  profileSub: {
    fontSize: 14,
    marginTop: 4,
  },
  manageBtn: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 14,
    marginTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  manageText: {
    fontSize: 16,
    fontWeight: "500",
  },
  manageSub: {
    fontSize: 12.5,
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "500",
    paddingHorizontal: 18,
    paddingBottom: 8,
    paddingTop: 6,
  },
  groupCard: {
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    fontSize: 15.5,
    flex: 1,
    paddingRight: 12,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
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
    gap: 12,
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
    marginTop: 4,
  },
});
