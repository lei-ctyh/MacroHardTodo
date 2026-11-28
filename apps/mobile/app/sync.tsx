import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react-native";
import { formatTimestamp, resolveTestUrl } from "@macrohard-todo/core";
import { mobileAdapter } from "../src/adapter/mobileAdapter";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

type ProviderId = "jianguoyun" | "nextcloud" | "custom";

const PROVIDERS: {
  id: ProviderId;
  label: string;
  prefix: string;
  urlPlaceholder: string;
  userPlaceholder: string;
  passLabel: string;
  passPlaceholder: string;
}[] = [
  {
    id: "jianguoyun",
    label: "坚果云",
    prefix: "https://dav.jianguoyun.com/dav/",
    urlPlaceholder: "https://dav.jianguoyun.com/dav/MyTasks",
    userPlaceholder: "登录邮箱",
    passLabel: "应用密码",
    passPlaceholder: "在安全选项中生成的应用密码",
  },
  {
    id: "nextcloud",
    label: "Nextcloud",
    prefix: "https://",
    urlPlaceholder: "https://cloud.example.com/remote.php/dav/files/user/MyTasks",
    userPlaceholder: "用户名",
    passLabel: "应用密码 / 密码",
    passPlaceholder: "密码",
  },
  {
    id: "custom",
    label: "群晖 / 自定义",
    prefix: "https://",
    urlPlaceholder: "https://dav.example.com/MyTasks",
    userPlaceholder: "用户名",
    passLabel: "密码",
    passPlaceholder: "密码",
  },
];

function detectProvider(rawUrl?: string): ProviderId {
  const lower = (rawUrl ?? "").toLowerCase();
  if (!lower || lower.includes("jianguoyun.com")) return "jianguoyun";
  if (lower.includes("remote.php/dav")) return "nextcloud";
  return "custom";
}

export default function SyncScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const settings = useMobileStore((s) => s.db.settings);
  const sync = useMobileStore((s) => s.sync);
  const updateSettings = useMobileStore((s) => s.updateSettings);
  const syncNow = useMobileStore((s) => s.syncNow);

  const [provider, setProvider] = useState<ProviderId>(() =>
    detectProvider(settings.webdavUrl),
  );
  const [url, setUrl] = useState(
    settings.webdavUrl ?? "https://dav.jianguoyun.com/dav/",
  );
  const [user, setUser] = useState(settings.webdavUser ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [encrypt, setEncrypt] = useState(Boolean(settings.webdavEncrypt));
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const pw = await mobileAdapter.secretGet("webdav-password");
        const pp = await mobileAdapter.secretGet("sync-passphrase");
        if (pw) setPassword(pw);
        if (pp) setPassphrase(pp);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const currentProvider =
    PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  const selectProvider = (nextId: ProviderId) => {
    const next = PROVIDERS.find((p) => p.id === nextId);
    if (!next) return;
    const trimmed = url.trim();
    const isTemplate =
      !trimmed || PROVIDERS.some((p) => p.prefix === trimmed);
    if (isTemplate) {
      setUrl(nextId === "jianguoyun" ? next.prefix : "");
    }
    setProvider(nextId);
    setTestResult(null);
  };

  const handleTest = async () => {
    if (!url.trim() || !user.trim()) {
      setTestResult({ ok: false, text: "请先填写服务器地址和用户名" });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await mobileAdapter.webdavTest(
        resolveTestUrl(url),
        user.trim(),
        password,
      );
      if (res.status === 200 || res.status === 207) {
        setTestResult({ ok: true, text: "连接成功" });
      } else if (res.status === 401) {
        setTestResult({
          ok: false,
          text: "认证失败：请检查用户名与密码（坚果云需使用应用密码）",
        });
      } else if (res.status === 403) {
        setTestResult({
          ok: false,
          text: "无访问权限（HTTP 403），请检查账号权限或应用密码",
        });
      } else if (res.status === 404 || res.status === 409) {
        setTestResult({
          ok: false,
          text: "目标文件夹不存在，请先在网盘中创建该目录，或直接点「保存并同步」尝试自动创建",
        });
      } else {
        setTestResult({ ok: false, text: `服务器返回 HTTP ${res.status}` });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveAndSync = async () => {
    if (!url.trim() || !user.trim()) {
      setTestResult({ ok: false, text: "请先填写服务器地址和用户名" });
      return;
    }
    if (encrypt && !passphrase) {
      setTestResult({ ok: false, text: "开启端到端加密时必须填写口令" });
      return;
    }
    setTestResult(null);
    try {
      updateSettings({
        webdavUrl: url.trim(),
        webdavUser: user.trim(),
        webdavEncrypt: encrypt,
      });
      await mobileAdapter.secretSet("webdav-password", password);
      if (encrypt) {
        await mobileAdapter.secretSet("sync-passphrase", passphrase);
      }
      await syncNow();
    } catch (err) {
      setTestResult({
        ok: false,
        text: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleClearConfig = () => {
    Alert.alert(
      "断开同步配置",
      "将清除本机保存的 WebDAV 地址与凭据（不会删除本地任务或远端网盘文件）。",
      [
        { text: "取消", style: "cancel" },
        {
          text: "断开",
          style: "destructive",
          onPress: () => {
            void (async () => {
              updateSettings({
                webdavUrl: undefined,
                webdavUser: undefined,
                webdavEncrypt: false,
                lastSyncAt: undefined,
              });
              await mobileAdapter.secretDelete("webdav-password").catch(() => {});
              await mobileAdapter.secretDelete("sync-passphrase").catch(() => {});
              setUrl("https://dav.jianguoyun.com/dav/");
              setUser("");
              setPassword("");
              setPassphrase("");
              setEncrypt(false);
              setTestResult(null);
            })();
          },
        },
      ],
    );
  };

  const lastSyncText = settings.lastSyncAt
    ? formatTimestamp(settings.lastSyncAt)
    : null;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.bgGrouped }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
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
        <Text style={[styles.headerTitle, { color: palette.text }]}>
          WebDAV 同步
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={[styles.doneBtn, { color: palette.accent }]}>完成</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* 服务商分段选择 */}
        <View
          style={[
            styles.segmented,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          {PROVIDERS.map((item) => {
            const active = provider === item.id;
            return (
              <Pressable
                key={item.id}
                style={[
                  styles.segmentedItem,
                  active && { backgroundColor: palette.accent },
                ]}
                onPress={() => selectProvider(item.id)}
              >
                <Text
                  style={[
                    styles.segmentedLabel,
                    { color: active ? "#ffffff" : palette.textSecondary },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 连接参数卡片 */}
        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
            服务器地址
          </Text>
          <TextInput
            value={url}
            onChangeText={(v) => {
              setUrl(v);
              setTestResult(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder={currentProvider.urlPlaceholder}
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { color: palette.text, borderColor: palette.border },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            用户名
          </Text>
          <TextInput
            value={user}
            onChangeText={(v) => {
              setUser(v);
              setTestResult(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={currentProvider.userPlaceholder}
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { color: palette.text, borderColor: palette.border },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            {currentProvider.passLabel}（存系统安全凭据库）
          </Text>
          <View
            style={[
              styles.passwordWrap,
              { borderColor: palette.border },
            ]}
          >
            <TextInput
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setTestResult(null);
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={currentProvider.passPlaceholder}
              placeholderTextColor={palette.textMuted}
              style={[styles.passwordInput, { color: palette.text }]}
            />
            <Pressable
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={10}
              accessibilityLabel={showPassword ? "隐藏密码" : "显示密码"}
            >
              {showPassword ? (
                <EyeOff size={18} color={palette.textMuted} />
              ) : (
                <Eye size={18} color={palette.textMuted} />
              )}
            </Pressable>
          </View>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <View style={styles.switchRow}>
            <View style={styles.encryptTitleRow}>
              <Text style={{ color: palette.text, fontSize: 15 }}>
                端到端加密
              </Text>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: palette.bgGrouped },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: palette.textSecondary }]}
                >
                  AES-256
                </Text>
              </View>
            </View>
            <Switch
              value={encrypt}
              onValueChange={setEncrypt}
              trackColor={{ true: palette.accent }}
            />
          </View>

          {encrypt ? (
            <>
              <View
                style={[
                  styles.passwordWrap,
                  { borderColor: palette.border },
                ]}
              >
                <TextInput
                  value={passphrase}
                  onChangeText={setPassphrase}
                  secureTextEntry={!showPassphrase}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="输入与 PC 端一致的加密口令（丢失无法恢复）"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.passwordInput, { color: palette.text }]}
                />
                <Pressable
                  onPress={() => setShowPassphrase((v) => !v)}
                  hitSlop={10}
                >
                  {showPassphrase ? (
                    <EyeOff size={18} color={palette.textMuted} />
                  ) : (
                    <Eye size={18} color={palette.textMuted} />
                  )}
                </Pressable>
              </View>
              <Text style={[styles.encryptNote, { color: palette.textSecondary }]}>
                说明：移动端 AES-256 原生加解密模块将在 Phase 3（Development Build）接入；当前 Expo Go 预览建议先用明文模式测试互通。
              </Text>
            </>
          ) : null}
        </View>

        {/* 统一状态栏 */}
        {testResult ? (
          <View
            style={[
              styles.statusCard,
              {
                backgroundColor: testResult.ok
                  ? palette.dark
                    ? "#153224"
                    : "#e8f7ee"
                  : palette.dark
                    ? "#3a1b1d"
                    : "#fdecee",
              },
            ]}
          >
            {testResult.ok ? (
              <CheckCircle2 size={17} color="#16a34a" />
            ) : (
              <AlertTriangle size={17} color={palette.danger} />
            )}
            <Text
              style={[
                styles.statusCardText,
                { color: testResult.ok ? "#15803d" : palette.danger },
              ]}
            >
              {testResult.text}
            </Text>
          </View>
        ) : sync.error ? (
          <View
            style={[
              styles.statusCard,
              { backgroundColor: palette.dark ? "#3a1b1d" : "#fdecee" },
            ]}
          >
            <AlertTriangle size={17} color={palette.danger} />
            <Text style={[styles.statusCardText, { color: palette.danger }]}>
              {sync.error}
            </Text>
          </View>
        ) : sync.message ? (
          <View
            style={[
              styles.statusCard,
              { backgroundColor: palette.dark ? "#153224" : "#e8f7ee" },
            ]}
          >
            <CheckCircle2 size={17} color="#16a34a" />
            <Text style={[styles.statusCardText, { color: "#15803d" }]}>
              {sync.message}
              {lastSyncText ? ` · ${lastSyncText}` : ""}
            </Text>
          </View>
        ) : lastSyncText ? (
          <View style={styles.metaRow}>
            <Cloud size={15} color={palette.textSecondary} />
            <Text style={{ color: palette.textSecondary, fontSize: 13 }}>
              上次同步：{lastSyncText}
            </Text>
          </View>
        ) : null}

        {/* 操作按钮 */}
        <View style={styles.btnRow}>
          <Pressable
            style={[
              styles.secondaryBtn,
              { borderColor: palette.border, backgroundColor: palette.card },
            ]}
            onPress={() => void handleTest()}
            disabled={testing || sync.running}
          >
            {testing ? (
              <ActivityIndicator size="small" color={palette.accent} />
            ) : (
              <Text style={{ color: palette.text, fontSize: 15, fontWeight: "500" }}>
                测试连接
              </Text>
            )}
          </Pressable>

          <Pressable
            style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
            onPress={() => void handleSaveAndSync()}
            disabled={testing || sync.running}
          >
            {sync.running ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <View style={styles.primaryInner}>
                <RefreshCw size={15} color="#ffffff" />
                <Text style={{ color: "#ffffff", fontSize: 15, fontWeight: "600" }}>
                  保存并同步
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {settings.webdavUrl ? (
          <Pressable style={styles.clearBtn} onPress={handleClearConfig}>
            <Text style={{ color: palette.danger, fontSize: 14.5 }}>
              断开当前 WebDAV 配置
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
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
  headerTitle: { fontSize: 17, fontWeight: "600" },
  doneBtn: { fontSize: 16, fontWeight: "600", width: 48, textAlign: "right" },
  content: { padding: 16, gap: 14 },
  segmented: {
    flexDirection: "row",
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentedItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentedLabel: {
    fontSize: 13.5,
    fontWeight: "600",
  },
  card: {
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  label: { fontSize: 13, fontWeight: "500", marginTop: 2 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 4,
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 6,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  encryptTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  encryptNote: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  statusCardText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  btnRow: { flexDirection: "row", gap: 12 },
  secondaryBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
  },
  primaryBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 10,
  },
  primaryInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  clearBtn: {
    alignItems: "center",
    paddingVertical: 10,
  },
});
