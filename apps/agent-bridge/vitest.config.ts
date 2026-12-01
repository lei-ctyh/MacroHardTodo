import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const coreSrc = fileURLToPath(new URL("../../packages/core/src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@macrohard-todo/core": coreSrc,
    },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
