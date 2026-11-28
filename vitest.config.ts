import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@macrohard-todo/core": resolve(__dirname, "packages/core/src"),
    },
  },
});
