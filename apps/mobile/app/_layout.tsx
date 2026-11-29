import { useEffect } from "react";
import { AppState } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { applyMobileSystemLocale, useI18n } from "../src/hooks/useI18n";
import { useMobileStore } from "../src/store/useMobileStore";
import { usePalette } from "../src/theme/colors";

export default function RootLayout() {
  useI18n();
  const palette = usePalette();
  const ready = useMobileStore((s) => s.ready);

  useEffect(() => {
    applyMobileSystemLocale();
    void useMobileStore.getState().init();
  }, []);

  // 切回前台时刷新系统语言并自动拉取同步（间隔超过 60 秒）
  useEffect(() => {
    if (!ready) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      applyMobileSystemLocale();
      const st = useMobileStore.getState();
      const s = st.db.settings;
      if (!s.webdavUrl || !s.webdavUser || st.sync.running) return;
      if (Date.now() - (s.lastSyncAt ?? 0) > 60 * 1000) {
        void st.syncNow();
      }
    });
    return () => sub.remove();
  }, [ready]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.bg }}>
      <SafeAreaProvider>
        <StatusBar style={palette.dark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.bg },
            animation: "slide_from_right",
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="list/[id]" />
          <Stack.Screen name="task/[id]" />
          <Stack.Screen name="search" />
          <Stack.Screen
            name="settings"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="sync"
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
              gestureEnabled: true,
            }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
