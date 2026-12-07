import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const next = process.argv[2]?.replace(/^v/, "").trim();
if (!next || !/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(next)) {
  console.error("Usage: npm run bump <semver>  (e.g. npm run bump 0.2.0)");
  process.exit(1);
}

const root = resolve(import.meta.dirname, "..");

function updatePattern(relPath, pattern, replacement) {
  const full = resolve(root, relPath);
  const raw = readFileSync(full, "utf8");
  const updated = raw.replace(pattern, replacement);
  if (updated === raw) {
    throw new Error(`No version field updated in ${relPath}`);
  }
  writeFileSync(full, updated, "utf8");
  console.log(`Updated ${relPath} -> ${next}`);
}

const jsonTargets = [
  "package.json",
  "packages/core/package.json",
  "apps/desktop/package.json",
  "apps/desktop/src-tauri/tauri.conf.json",
  "apps/mobile/package.json",
  "apps/agent-bridge/package.json",
];

for (const rel of jsonTargets) {
  updatePattern(rel, /"version":\s*"[^"]+"/, `"version": "${next}"`);
}

updatePattern(
  "apps/desktop/src-tauri/Cargo.toml",
  /^version\s*=\s*"[^"]+"/m,
  `version = "${next}"`,
);
updatePattern(
  "apps/mobile/app.config.ts",
  /version:\s*"[^"]+"/,
  `version: "${next}"`,
);

console.log(`\nNext steps:`);
console.log(`  1. Sync Cargo.lock: cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml`);
console.log(`  2. Update CHANGELOG.md for v${next}`);
console.log(`  3. Verify lockstep & changelog: npm run check:release -- --tag v${next}`);
console.log(
  `  4. git add ${[...jsonTargets, "apps/desktop/src-tauri/Cargo.toml", "apps/desktop/src-tauri/Cargo.lock", "apps/mobile/app.config.ts", "CHANGELOG.md"].join(" ")}`,
);
console.log(`  5. git commit -m "chore(release): v${next}"`);
console.log(`  6. git tag v${next} && git push origin master --tags`);
