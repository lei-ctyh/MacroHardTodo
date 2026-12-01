import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(scriptsDir, "..");

await build({
  entryPoints: {
    cli: path.join(packageRoot, "src", "bin.ts"),
    mcp: path.join(packageRoot, "src", "mcp-bin.ts"),
  },
  outdir: path.join(packageRoot, "dist"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  banner: { js: "#!/usr/bin/env node" },
  sourcemap: false,
  logLevel: "info",
});
