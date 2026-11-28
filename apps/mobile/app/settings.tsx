import { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight } from "lucide-react-native";
import { profileDisplay } from "@macrohard-todo/core";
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
        {/* 顶部用户卡片 */}
        <View style={[styles.profileCard, { backgroundColor: palette.card }]}>
          <View style={[styles.avatar, { backgroundColor: palette.accent }]}>
            <Text style={styles.avatarText}>
              {profile.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.profileName, { color: palette.text }]}>
            {profile.name}
          </Text>
          {profile.subtitle ? (
            <Text style={[styles.profileSub, { color: palette.textSecondary }]}>
              {profile.subtitle}
            </Text>
          ) : null}

          <Pressable
            style={[styles.manageBtn, { borderTopColor: palette.border }]}
            onPress={() => router.push("/sync")}
          >
            <Text style={[styles.manageText, { color: palette.accent }]}>
              WebDAV 同步与加密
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
});
