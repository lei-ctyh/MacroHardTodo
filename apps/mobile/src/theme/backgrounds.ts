import type { ImageSourcePropType } from "react-native";

export const APP_LOGO: ImageSourcePropType = require("../../../../packages/assets/logo.png");

/** 直接引用 packages/assets/backgrounds 下的 14 套 CC0 实景壁纸（与桌面端零重复共享） */
export const PRESET_BACKGROUNDS: Record<string, ImageSourcePropType> = {
  dawn: require("../../../../packages/assets/backgrounds/dawn.jpg"),
  sea: require("../../../../packages/assets/backgrounds/sea.jpg"),
  forest: require("../../../../packages/assets/backgrounds/forest.jpg"),
  night: require("../../../../packages/assets/backgrounds/night.jpg"),
  desert: require("../../../../packages/assets/backgrounds/desert.jpg"),
  aurora: require("../../../../packages/assets/backgrounds/aurora.webp"),
  city: require("../../../../packages/assets/backgrounds/city.jpg"),
  bloom: require("../../../../packages/assets/backgrounds/bloom.jpg"),
  alpine: require("../../../../packages/assets/backgrounds/alpine.jpg"),
  autumn: require("../../../../packages/assets/backgrounds/autumn.jpg"),
  lake: require("../../../../packages/assets/backgrounds/lake.jpg"),
  sakura: require("../../../../packages/assets/backgrounds/sakura.jpg"),
  canyon: require("../../../../packages/assets/backgrounds/canyon.webp"),
  nebula: require("../../../../packages/assets/backgrounds/nebula.jpg"),
};
