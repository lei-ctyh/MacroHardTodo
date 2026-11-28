import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { resolveTestUrl } from "@macrohard-todo/core";
import { mobileAdapter } from "../src/adapter/mobileAdapter";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

const PRESETS = [
  { label: "坚果云", url: "https://dav.jianguoyun.com/dav/" },
  { label: "Nextcloud", url: "https://your-server/remote.php/dav/files/USER/" },
  { label: "群晖 NAS", url: "https://your-nas:5006/" },
];

export default function SyncScreen() {
  const insets = useSafeAreaInsets();
  const palette = usePalette();
  const settings = useMobileStore((s) => s.db.settings);
  const sync = useMobileStore((s) => s.sync);
  const updateSettings = useMobileStore((s) => s.updateSettings);
  const syncNow = useMobileStore((s) => s.syncNow);

  const [url, setUrl] = useState(settings.webdavUrl ?? "");
  const [user, setUser] = useState(settings.webdavUser ?? "");
  const [password, setPassword] = useState("");
  const [encrypt, setEncrypt] = useState(Boolean(settings.webdavEncrypt));
  const [passphrase, setPassphrase] = useState("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    void (async () => {
      const pw = await mobileAdapter.secretGet("webdav-password");
      const pp = await mobileAdapter.secretGet("sync-passphrase");
      if (pw) setPassword(pw);
      if (pp) setPassphrase(pp);
    })();
  }, []);

  const handleTest = async () => {
    if (!url.trim() || !user.trim() || !password) {
      Alert.alert("提示", "请先填写 WebDAV 地址、用户名和密码");
      return;
    }
    setTesting(true);
    try {
      const res = await mobileAdapter.webdavTest(
        resolveTestUrl(url),
        user.trim(),
        password,
      );
      if (res.status >= 200 && res.status < 300) {
        Alert.alert("连接成功", `服务器返回 HTTP ${res.status}`);
      } else {
        Alert.alert("连接异常", `服务器返回 HTTP ${res.status}`);
      }
    } catch (err) {
      Alert.alert("连接失败", String(err));
    } finally {
      setTesting(false);
    }
  };

  const handleSaveAndSync = async () => {
    updateSettings({
      webdavUrl: url.trim(),
      webdavUser: user.trim(),
      webdavEncrypt: encrypt,
    });
    if (password) await mobileAdapter.secretSet("webdav-password", password);
    if (encrypt && passphrase) {
      await mobileAdapter.secretSet("sync-passphrase", passphrase);
    }
    await syncNow();
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.bgGrouped }]}>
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
          <Text style={[styles.doneBtn, { color: palette.accent }]}>关闭</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.presetsRow}>
          {PRESETS.map((p) => (
            <Pressable
              key={p.label}
              style={[
                styles.presetChip,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
              onPress={() => setUrl(p.url)}
            >
              <Text style={{ color: palette.text, fontSize: 13 }}>{p.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: palette.card }]}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
            WebDAV 地址
          </Text>
          <TextInput
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            keyboardType="url"
            placeholder="https://dav.jianguoyun.com/dav/MyTasks"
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
            onChangeText={setUser}
            autoCapitalize="none"
            placeholder="登录邮箱或账号"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { color: palette.text, borderColor: palette.border },
            ]}
          />

          <Text style={[styles.label, { color: palette.textSecondary }]}>
            应用密码（存系统安全凭据库）
          </Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="WebDAV 应用专用密码"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.input,
              { color: palette.text, borderColor: palette.border },
            ]}
          />

          <View style={styles.switchRow}>
            <Text style={{ color: palette.text, fontSize: 15 }}>
              启用 MHT1 端到端加密
            </Text>
            <Switch
              value={encrypt}
              onValueChange={setEncrypt}
              trackColor={{ true: palette.accent }}
            />
          </View>

          {encrypt ? (
            <TextInput
              value={passphrase}
              onChangeText={setPassphrase}
              secureTextEntry
              placeholder="输入与 PC 端一致的加密口令"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { color: palette.text, borderColor: palette.border },
              ]}
            />
          ) : null}
        </View>

        {sync.message ? (
          <Text style={[styles.statusText, { color: palette.accent }]}>
            {sync.message}
          </Text>
        ) : null}
        {sync.error ? (
          <Text style={[styles.statusText, { color: palette.danger }]}>
            {sync.error}
          </Text>
        ) : null}

        <View style={styles.btnRow}>
          <Pressable
            style={[
              styles.secondaryBtn,
              { borderColor: palette.border, backgroundColor: palette.card },
            ]}
            onPress={() => void handleTest()}
            disabled={testing}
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
            disabled={sync.running}
          >
            {sync.running ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={{ color: "#ffffff", fontSize: 15, fontWeight: "600" }}>
                保存并同步
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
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
  headerTitle: { fontSize: 17, fontWeight: "600" },
  doneBtn: { fontSize: 16, fontWeight: "600", width: 48, textAlign: "right" },
  content: { padding: 16, gap: 14 },
  presetsRow: { flexDirection: "row", gap: 8 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: "500" },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 4,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  statusText: { fontSize: 13.5, paddingHorizontal: 4 },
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
});
