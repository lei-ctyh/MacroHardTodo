import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const coreSrc = resolve(__dirname, "packages/core/src");

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      reportsDirectory: "coverage",
      include: [
        "packages/core/src/**/*.ts",
        "apps/desktop/src/store/**/*.ts",
        "apps/agent-bridge/src/**/*.ts",
      ],
      exclude: [
        "**/*.d.ts",
        "**/types.ts",
        "**/index.ts",
        "apps/agent-bridge/src/bin.ts",
        "apps/agent-bridge/src/mcp-bin.ts",
      ],
      thresholds: {
        "packages/core/src/domain/**/*.ts": {
          lines: 80,
          statements: 80,
          branches: 75,
          functions: 75,
        },
        "packages/core/src/sync/**/*.ts": {
          lines: 90,
          statements: 90,
          branches: 75,
          functions: 90,
        },
        "packages/core/src/logging/**/*.ts": {
          lines: 80,
          statements: 80,
          branches: 75,
          functions: 80,
        },
      },
    },
    projects: [
      {
        resolve: {
          alias: {
            "@macrohard-todo/core": coreSrc,
          },
        },
        test: {
          name: "core",
          environment: "node",
          include: ["packages/core/tests/**/*.test.ts"],
        },
      },
      {
        resolve: {
          alias: {
            "@macrohard-todo/core": coreSrc,
          },
        },
        test: {
          name: "desktop",
          environment: "node",
          include: ["apps/desktop/tests/**/*.test.ts"],
        },
      },
      {
        esbuild: {
          // Cross-platform tests (e.g. tests/crypto-golden.test.ts) import pure-TS
          // helpers from apps/mobile without installing Expo in root-only CI jobs.
          tsconfigRaw: "{}",
        },
        resolve: {
          alias: {
            "@macrohard-todo/core": coreSrc,
          },
        },
        test: {
          name: "assets",
          environment: "node",
          include: ["tests/**/*.test.ts", "apps/mobile/tests/**/*.test.ts"],
        },
      },
      "apps/agent-bridge/vitest.config.ts",
    ],
  },
});
