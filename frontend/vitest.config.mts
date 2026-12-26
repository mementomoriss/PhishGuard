import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve("src"),
      // The real entry point throws unless it is loaded by a Server Component.
      "server-only": path.resolve("node_modules/server-only/empty.js"),
      // An editor on Windows can open a terminal in "c:\" instead of "C:\". Vite
      // always resolves to "C:\", which would load a second copy of Vitest that
      // knows of no tests. This keeps the spelling the running copy was started with.
      vitest: path.resolve("node_modules/vitest/dist/index.js"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
