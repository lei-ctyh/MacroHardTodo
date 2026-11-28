import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cloud,
  ExternalLink,
  Infinity as InfinityIcon,
  Info,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Star,
  X,
} from "lucide-react-native";
import {
  formatTimestamp,
  profileDisplay,
  weekStartsOnLabel,
  type ToggleableSmartViewId,
} from "@macrohard-todo/core";
import { useMobileStore } from "../../src/store/useMobileStore";
import { useAvatar } from "../../src/hooks/useAvatar";
import { APP_LOGO } from "../../src/theme/backgrounds";
import { usePalette } from "../../src/theme/colors";

const THEME_OPTIONS = [
  { value: "light", label: "浅色主题" },
  { value: "dark", label: "深色主题" },
  { value: "system", label: "跟随系统主题" },
] as const;

const SMART_LIST_ITEMS: {
  id: ToggleableSmartViewId;
  label: string;
  color: string;
}[] = [
  { id: "important", label: "重要", color: "#c239b3" },
  { id: "planned", label: "计划内", color: "#0f766e" },
  { id: "completed", label: "已完成", color: "#64748b" },
  { id: "all", label: "全部", color: "#4f46e5" },
];

const APP_VERSION = Constants.expoConfig?.version ?? "0.1.0";
const REPO_URL = "https://github.com/lei-ctyh/MacroHardTodo";
const RELEASES_URL = `${REPO_URL}/releases`;
const CHANGELOG_URL = `${REPO_URL}/blob/master/CHANGELOG.md`;
const BUG_REPORT_URL = `${REPO_URL}/issues/new?template=bug_report.yml`;
const FEATURE_REQUEST_URL = `${REPO_URL}/issues/new?template=feature_request.yml`;

function SmartListIcon({
  id,
  color,
}: {
  id: ToggleableSmartViewId;
  color: string;
}) {
  switch (id) {
    case "important":
      return <Star size={18} color={color} />;
    case "planned":
      return <Calendar size={18} color={color} />;
    case "completed":
      return <CheckCircle2 size={18} color={color} />;
    case "all":
      return <InfinityIcon size={18} color={color} />;
  }
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const db = useMobileStore((s) => s.db);
  const settings = db.settings;
  const sync = useMobileStore((s) => s.sync);
  const updateSettings = useMobileStore((s) => s.updateSettings);
  const syncNow = useMobileStore((s) => s.syncNow);
  const { avatarUri } = useAvatar();

  const profile = useMemo(() => profileDisplay(db), [db]);
  const [starBannerVisible, setStarBannerVisible] = useState(true);

  const openProfileEdit = () => {
    router.push("/settings/profile");
  };

  const openExternal = (url: string) => {
    void Linking.openURL(url).catch(() => {});
  };

  const hasWebdav = Boolean(settings.webdavUrl && settings.webdavUser);
  const syncSummary = sync.running
    ? "正在同步…"
    : sync.error
      ? `同步失败：${sync.error}`
      : hasWebdav
        ? settings.lastSyncAt
          ? `上次同步：${formatTimestamp(settings.lastSyncAt)}`
          : "尚未同步"
        : "未配置";

  const purgeLabel =
    settings.autoPurgeCompletedDays === 0
      ? "关闭"
      : `${settings.autoPurgeCompletedDays} 天后`;

  return (
    <View style={[styles.container, { backgroundColor: palette.bgGrouped }]}>
      {/* 标准 iOS Page Sheet 顶部栏（iOS 抽屉自带顶部避让，不叠加 insets.top） */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.card,
            borderBottomColor: palette.border,
            paddingTop: Platform.OS === "ios" ? 16 : insets.top + 12,
          },
        ]}
      >
        <View style={styles.headerSpacer} />
        <Text style={[styles.headerTitle, { color: palette.text }]}>设置</Text>
        <Pressable
          style={styles.doneWrap}
          onPress={() => router.back()}
          hitSlop={10}
        >
          <Text style={[styles.doneBtn, { color: palette.accent }]}>完成</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* 1. 顶部个人资料卡 */}
        <View style={[styles.profileCard, { backgroundColor: palette.card }]}>
          <Pressable style={styles.profileTap} onPress={openProfileEdit}>
            <View
              style={[
                styles.avatarWrap,
                { borderColor: palette.border, backgroundColor: palette.bgGrouped },
              ]}
            >
              <Image
                source={avatarUri ? { uri: avatarUri } : APP_LOGO}
                style={styles.avatarImg}
                resizeMode="cover"
              />
            </View>
            <Text style={[styles.profileName, { color: palette.text }]}>
              {profile.name}
            </Text>
            {profile.subtitle ? (
              <Text style={[styles.profileSub, { color: palette.textSecondary }]}>
                {profile.subtitle}
              </Text>
            ) : null}
          </Pressable>

          <Pressable
            style={[styles.manageBtn, { borderTopColor: palette.border }]}
            onPress={openProfileEdit}
          >
            <Text style={[styles.manageText, { color: palette.accent }]}>
              编辑资料
            </Text>
          </Pressable>
        </View>

        {/* 2. 常规 */}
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
            label="播放完成提示音"
            value={settings.playCompletionSound}
            onValueChange={(v) => updateSettings({ playCompletionSound: v })}
          />
          <SwitchRow
            label="在删除前确认"
            value={settings.confirmBeforeDelete}
            onValueChange={(v) => updateSettings({ confirmBeforeDelete: v })}
          />
          <Pressable
            style={[styles.linkRow, { borderBottomWidth: 0 }]}
            onPress={() => router.push("/settings/week-start")}
          >
            <Text style={[styles.rowLabel, { color: palette.text }]}>一周的开始</Text>
            <View style={styles.rowRight}>
              <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                {weekStartsOnLabel(settings.weekStartsOn)}
              </Text>
              <ChevronRight size={18} color={palette.textMuted} />
            </View>
          </Pressable>
        </View>

        {/* 3. 主题 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          主题
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.card }]}>
          {THEME_OPTIONS.map((opt, idx) => {
            const selected = settings.theme === opt.value;
            const last = idx === THEME_OPTIONS.length - 1;
            return (
              <Pressable
                key={opt.value}
                style={[
                  styles.linkRow,
                  !last && { borderBottomColor: palette.border },
                  last && { borderBottomWidth: 0 },
                ]}
                onPress={() => updateSettings({ theme: opt.value })}
              >
                <Text style={[styles.rowLabel, { color: palette.text }]}>
                  {opt.label}
                </Text>
                {selected ? (
                  <Check size={19} color={palette.accent} strokeWidth={2.5} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {/* 4. 智能列表 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          智能列表
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.card }]}>
          {SMART_LIST_ITEMS.map((item) => (
            <View
              key={item.id}
              style={[
                styles.switchRow,
                {
                  borderBottomColor: palette.border,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.iconRowLeft}>
                <SmartListIcon id={item.id} color={item.color} />
                <Text style={[styles.rowLabel, { color: palette.text }]}>
                  {item.label}
                </Text>
              </View>
              <Switch
                value={settings.smartListVisibility?.[item.id] !== false}
                onValueChange={(v) =>
                  updateSettings({
                    smartListVisibility: {
                      ...settings.smartListVisibility,
                      [item.id]: v,
                    },
                  })
                }
                trackColor={{ true: palette.accent }}
              />
            </View>
          ))}
          <SwitchRow
            label="自动隐藏空的智能列表"
            value={settings.autoHideEmptySmartLists}
            onValueChange={(v) => updateSettings({ autoHideEmptySmartLists: v })}
          />
          <SwitchRow
            label="在“我的一天”中显示“今天截止”的任务"
            value={settings.showDueTodayInMyDay}
            onValueChange={(v) => updateSettings({ showDueTodayInMyDay: v })}
            last
          />
        </View>

        {/* 5. 通知 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          通知
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.card }]}>
          <View style={styles.switchRow}>
            <View style={styles.iconRowLeft}>
              <Bell size={18} color={palette.textSecondary} />
              <Text style={[styles.rowLabel, { color: palette.text }]}>提醒</Text>
            </View>
            <Switch
              value={settings.reminderEnabled}
              onValueChange={(v) => updateSettings({ reminderEnabled: v })}
              trackColor={{ true: palette.accent }}
            />
          </View>
        </View>

        {/* 6. 同步与数据 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          同步与数据
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.card }]}>
          <Pressable
            style={[styles.syncRow, { borderBottomColor: palette.border }]}
            onPress={() => router.push("/sync")}
          >
            <Cloud size={19} color={palette.accent} />
            <View style={styles.syncTextWrap}>
              <Text style={[styles.rowTitle, { color: palette.text }]}>
                WebDAV 同步
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.syncSub,
                  { color: sync.error ? palette.danger : palette.textSecondary },
                ]}
              >
                {syncSummary}
              </Text>
            </View>
            {hasWebdav ? (
              <Pressable
                style={[styles.syncPillBtn, { backgroundColor: palette.accent }]}
                disabled={sync.running}
                onPress={(e) => {
                  e.stopPropagation();
                  void syncNow();
                }}
              >
                {sync.running ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.syncPillText}>同步</Text>
                )}
              </Pressable>
            ) : null}
            <ChevronRight size={18} color={palette.textMuted} />
          </Pressable>

          <Pressable
            style={[styles.linkRow, { borderBottomWidth: 0 }]}
            onPress={() => router.push("/settings/auto-purge")}
          >
            <View style={styles.iconRowLeft}>
              <Clock size={18} color={palette.textSecondary} />
              <Text style={[styles.rowLabel, { color: palette.text }]}>
                自动清理已完成任务
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={{ color: palette.textSecondary, fontSize: 15 }}>
                {purgeLabel}
              </Text>
              <ChevronRight size={18} color={palette.textMuted} />
            </View>
          </Pressable>
        </View>

        {/* 7. 关于 */}
        <Text style={[styles.sectionHeader, { color: palette.textSecondary }]}>
          关于
        </Text>
        <View style={[styles.aboutCard, { backgroundColor: palette.card }]}>
          <View style={styles.aboutHead}>
            <Image source={APP_LOGO} style={styles.aboutLogo} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.aboutName, { color: palette.text }]}>
                MacroHard Todo
              </Text>
              <Text style={[styles.aboutSub, { color: palette.textSecondary }]}>
                版本 v{APP_VERSION} · MIT
              </Text>
            </View>
            <Pressable
              style={[
                styles.checkBtn,
                { borderColor: palette.border, backgroundColor: palette.bgGrouped },
              ]}
              onPress={() => openExternal(RELEASES_URL)}
            >
              <RefreshCw size={13} color={palette.text} />
              <Text style={{ color: palette.text, fontSize: 13, fontWeight: "500" }}>
                检查更新
              </Text>
            </Pressable>
          </View>

          <View style={styles.aboutGrid}>
            <View style={styles.aboutGridRow}>
              <Pressable
                style={[styles.aboutChip, { backgroundColor: palette.bgGrouped }]}
                onPress={() => openExternal(REPO_URL)}
              >
                <ExternalLink size={14} color={palette.textSecondary} />
                <Text style={[styles.aboutChipText, { color: palette.text }]}>
                  GitHub 仓库
                </Text>
              </Pressable>
              <Pressable
                style={[styles.aboutChip, { backgroundColor: palette.bgGrouped }]}
                onPress={() => openExternal(CHANGELOG_URL)}
              >
                <Sparkles size={14} color={palette.textSecondary} />
                <Text style={[styles.aboutChipText, { color: palette.text }]}>
                  更新日志
                </Text>
              </Pressable>
            </View>
            <View style={styles.aboutGridRow}>
              <Pressable
                style={[styles.aboutChip, { backgroundColor: palette.bgGrouped }]}
                onPress={() => openExternal(BUG_REPORT_URL)}
              >
                <Info size={14} color={palette.textSecondary} />
                <Text style={[styles.aboutChipText, { color: palette.text }]}>
                  问题反馈
                </Text>
              </Pressable>
              <Pressable
                style={[styles.aboutChip, { backgroundColor: palette.bgGrouped }]}
                onPress={() => openExternal(FEATURE_REQUEST_URL)}
              >
                <Lightbulb size={14} color={palette.textSecondary} />
                <Text style={[styles.aboutChipText, { color: palette.text }]}>
                  功能建议
                </Text>
              </Pressable>
            </View>
          </View>

          {starBannerVisible ? (
            <View
              style={[
                styles.starBanner,
                {
                  backgroundColor: palette.dark ? "#2b2517" : "#fff9e6",
                  borderColor: palette.dark ? "#4a3d1f" : "#f4e2a8",
                },
              ]}
            >
              <Star size={16} color="#eab308" fill="#eab308" />
              <Text
                style={[
                  styles.starText,
                  { color: palette.dark ? "#f5d67b" : "#7a5b00" },
                ]}
              >
                今日待办 +1：去 GitHub 给项目点颗星
              </Text>
              <Pressable
                style={[styles.starCta, { backgroundColor: palette.accent }]}
                onPress={() => openExternal(REPO_URL)}
              >
                <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "600" }}>
                  去点 Star
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setStarBannerVisible(false)}
                hitSlop={8}
                accessibilityLabel="关闭提示"
              >
                <X size={15} color={palette.textMuted} />
              </Pressable>
            </View>
          ) : null}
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
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  headerSpacer: {
    width: 48,
  },
  doneWrap: {
    width: 48,
    alignItems: "flex-end",
  },
  doneBtn: {
    fontSize: 16,
    fontWeight: "600",
  },
  profileCard: {
    alignItems: "center",
    paddingTop: 22,
    marginBottom: 16,
  },
  profileTap: {
    alignItems: "center",
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginBottom: 10,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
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
  iconRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    paddingRight: 12,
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
    paddingRight: 10,
  },
  rowTitle: {
    fontSize: 15.5,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  syncRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  syncTextWrap: {
    flex: 1,
    gap: 2,
  },
  syncSub: {
    fontSize: 12.5,
  },
  syncPillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 52,
    alignItems: "center",
  },
  syncPillText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  aboutCard: {
    padding: 16,
    gap: 14,
    marginBottom: 16,
  },
  aboutHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  aboutLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  aboutName: {
    fontSize: 16.5,
    fontWeight: "600",
  },
  aboutSub: {
    fontSize: 13,
    marginTop: 2,
  },
  checkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aboutGrid: {
    gap: 8,
  },
  aboutGridRow: {
    flexDirection: "row",
    gap: 8,
  },
  aboutChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  aboutChipText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  starBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  starText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  starCta: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
});
