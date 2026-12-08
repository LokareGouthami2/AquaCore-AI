import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    // xlsx's internal `require('./dist/cpexcel.js')` resolves relative to
    // the wrong root when Vitest transforms it — load it as a plain Node
    // module instead of transforming it.
    server: { deps: { inline: ["xlsx"] } },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
