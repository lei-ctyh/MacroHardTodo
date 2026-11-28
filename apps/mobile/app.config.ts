import type { ExpoConfig } from "expo/config";

const APP_GROUP = "group.com.macrohardtodo.app";

const config: ExpoConfig = {
  name: "MacroHard Todo",
  slug: "macrohard-todo",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "macrohardtodo",
  userInterfaceStyle: "automatic",
  ios: {
    bundleIdentifier: "com.macrohardtodo.app",
    supportsTablet: true,
    entitlements: {
      "com.apple.security.application-groups": [APP_GROUP],
    },
    infoPlist: {
      CFBundleDevelopmentRegion: "zh_CN",
    },
  },
  android: {
    package: "com.macrohardtodo.app",
    adaptiveIcon: {
      backgroundColor: "#2564cf",
    },
    permissions: ["POST_NOTIFICATIONS", "SCHEDULE_EXACT_ALARM"],
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    [
      "expo-notifications",
      {
        color: "#2564cf",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "允许 MacroHard Todo 访问相册以更换头像或选择自定义背景图片",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appGroup: APP_GROUP,
  },
};

export default config;
