import type { ExpoConfig } from "expo/config";

const APP_GROUP = "group.com.macrohardtodo.app";

/** Dev-client builds connect to Metro over plain HTTP (FRP/LAN); release builds keep ATS strict. */
const devClientBuild = process.env.EXPO_DEV_CLIENT_BUILD === "1";

const config: ExpoConfig = {
  name: "MacroHard Todo",
  slug: "macrohard-todo",
  version: "0.1.0",
  orientation: "portrait",
  scheme: "macrohardtodo",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: "com.macrohardtodo.app",
    supportsTablet: true,
    entitlements: {
      "com.apple.security.application-groups": [APP_GROUP],
    },
    infoPlist: {
      CFBundleDevelopmentRegion: "en",
      CFBundleLocalizations: ["en", "zh-Hans"],
      ...(devClientBuild
        ? {
            NSAppTransportSecurity: {
              NSAllowsArbitraryLoads: true,
              NSAllowsArbitraryLoadsInWebContent: true,
            },
          }
        : {}),
    },
  },
  android: {
    package: "com.macrohardtodo.app",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#ffffff",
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
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        imageWidth: 180,
        resizeMode: "contain",
        backgroundColor: "#ffffff",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "允许 MacroHard Todo 访问相册以更换头像、自定义背景或添加任务附件",
        cameraPermission: "允许 MacroHard Todo 使用相机拍摄任务附件照片",
      },
    ],
    "expo-document-picker",
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appGroup: APP_GROUP,
  },
};

export default config;
