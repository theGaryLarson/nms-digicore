import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { URL } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    include: [
      "app/components/galaxy/**/__tests__/**/*.{test,spec}.{ts,tsx}",
      "app/components/galaxy/**/*.{test,spec}.{ts,tsx}",
    ],
    environment: "jsdom",
  },
  css: {
    // Avoid loading project PostCSS config during tests; we don't need Tailwind in unit tests
    postcss: { plugins: [] },
  },
});
