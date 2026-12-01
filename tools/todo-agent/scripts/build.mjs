import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(scriptsDir, "..");

await build({
  entryPoints: [path.join(packageRoot, "src", "bin.ts")],
  outfile: path.join(packageRoot, "dist", "cli.js"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  banner: { js: "#!/usr/bin/env node" },
  sourcemap: false,
  logLevel: "info",
});
