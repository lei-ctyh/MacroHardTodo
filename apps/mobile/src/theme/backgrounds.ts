import type { ImageSourcePropType } from "react-native";

export const APP_LOGO: ImageSourcePropType = require("../../../../packages/assets/logo.png");

/**
 * 14 套 SVG 壁纸的移动端 WebP 导出（2400×1500，由 scripts/gen-backgrounds.mjs 生成）。
 * React Native 的 ImageBackground 无法渲染 SVG，所以与桌面端共用同一批 SVG 源图、各自消费对应格式。
 */
export const PRESET_BACKGROUNDS: Record<string, ImageSourcePropType> = {
  dawn: require("../../../../packages/assets/backgrounds/exports/dawn.webp"),
  sea: require("../../../../packages/assets/backgrounds/exports/sea.webp"),
  forest: require("../../../../packages/assets/backgrounds/exports/forest.webp"),
  night: require("../../../../packages/assets/backgrounds/exports/night.webp"),
  desert: require("../../../../packages/assets/backgrounds/exports/desert.webp"),
  aurora: require("../../../../packages/assets/backgrounds/exports/aurora.webp"),
  city: require("../../../../packages/assets/backgrounds/exports/city.webp"),
  bloom: require("../../../../packages/assets/backgrounds/exports/bloom.webp"),
  alpine: require("../../../../packages/assets/backgrounds/exports/alpine.webp"),
  autumn: require("../../../../packages/assets/backgrounds/exports/autumn.webp"),
  lake: require("../../../../packages/assets/backgrounds/exports/lake.webp"),
  sakura: require("../../../../packages/assets/backgrounds/exports/sakura.webp"),
  canyon: require("../../../../packages/assets/backgrounds/exports/canyon.webp"),
  nebula: require("../../../../packages/assets/backgrounds/exports/nebula.webp"),
};
