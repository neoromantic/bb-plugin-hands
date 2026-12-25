import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    projects: [
      {
        extends: true,
        test: { name: "node", include: ["src/**/*.test.ts", "*.test.ts"], environment: "node" },
      },
      { extends: true, test: { name: "app", include: ["*.test.tsx"], environment: "jsdom" } },
    ],
  },
});
