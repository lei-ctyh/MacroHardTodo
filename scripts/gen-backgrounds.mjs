#!/usr/bin/env node
/**
 * 从 packages/assets/backgrounds/*.svg 生成移动端使用的 WebP 导出图。
 *
 * 桌面端直接使用 SVG（矢量），移动端 ImageBackground 不支持 SVG，
 * 因此以同样的 SVG 为源，导出 2400×1500 的 WebP（16:10，覆盖 3x 屏幕）。
 *
 * 用法：node scripts/gen-backgrounds.mjs
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const BG_DIR = path.join(ROOT, "packages", "assets", "backgrounds");
const OUT_DIR = path.join(BG_DIR, "exports");

const SOURCE_WIDTH = 1920;
const TARGET_WIDTH = 2400;
const TARGET_HEIGHT = 1500;
const MAX_BYTES = 400 * 1024;

/** 让 librsvg 直接以目标分辨率栅格化，避免二次放大导致发虚 */
const DENSITY = Math.round((TARGET_WIDTH / SOURCE_WIDTH) * 72);

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const sources = (await readdir(BG_DIR))
    .filter((name) => name.endsWith(".svg"))
    .sort();

  if (sources.length === 0) {
    throw new Error(`No SVG sources found in ${BG_DIR}`);
  }

  const rows = [];
  let failed = false;

  for (const name of sources) {
    const id = path.basename(name, ".svg");
    const source = path.join(BG_DIR, name);
    const target = path.join(OUT_DIR, `${id}.webp`);

    await sharp(source, { density: DENSITY })
      .resize(TARGET_WIDTH, TARGET_HEIGHT, { fit: "cover" })
      .webp({ quality: 85, effort: 5 })
      .toFile(target);

    const info = await stat(target);
    rows.push({ id, size: `${(info.size / 1024).toFixed(1)} KB` });
    if (info.size > MAX_BYTES) {
      console.error(
        `✗ ${id}: ${(info.size / 1024).toFixed(1)} KB exceeds ${MAX_BYTES / 1024} KB cap`,
      );
      failed = true;
    }
  }

  console.table(rows);
  console.log(`Generated ${rows.length} WebP files → ${path.relative(ROOT, OUT_DIR)}`);
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
