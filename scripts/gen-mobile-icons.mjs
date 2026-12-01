/**
 * 从桌面端图标生成移动端 App 图标与启动图。
 * 用法：node scripts/gen-mobile-icons.mjs
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE = path.join(ROOT, "apps", "desktop", "src-tauri", "icons", "icon.png");
const OUT_DIR = path.join(ROOT, "apps", "mobile", "assets");

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

async function compose(size, logoSize, background) {
  const logo = await sharp(SOURCE)
    .resize(logoSize, logoSize, { fit: "contain", background: TRANSPARENT })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toBuffer();
}

await mkdir(OUT_DIR, { recursive: true });

// iOS/通用图标：不透明，白底 + 蓝色对勾（Apple 不接受透明/带 alpha 的图标）
await sharp(await compose(1024, 760, WHITE))
  .flatten({ background: WHITE })
  .removeAlpha()
  .png()
  .toFile(path.join(OUT_DIR, "icon.png"));

// Android 自适应图标前景：透明底，对勾落在安全区内
await sharp(await compose(1024, 620, TRANSPARENT)).toFile(
  path.join(OUT_DIR, "adaptive-icon.png"),
);

// 启动图：透明底，由 expo-splash-screen 叠加在白底上
await sharp(await compose(1024, 600, TRANSPARENT)).toFile(
  path.join(OUT_DIR, "splash-icon.png"),
);

console.log("Mobile icons written to", OUT_DIR);
