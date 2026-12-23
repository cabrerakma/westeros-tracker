/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// @ts-expect-error plain .mjs module without types
import { devApi } from "./scripts/dev-api.mjs";

export default defineConfig({
  plugins: [react(), devApi()],
  // Relative base so the static build works from any GitHub Pages sub-path.
  base: "./",
  test: { environment: "node", include: ["src/**/*.test.ts", "scripts/**/*.test.ts", "api/src/**/*.test.js", "api/shared/**/*.test.ts"] },
});
