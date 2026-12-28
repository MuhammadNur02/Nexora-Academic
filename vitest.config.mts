import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    coverage: {
      provider: "v8",
      // T6.1.1: fungsi murni (aturan bisnis & util) — target ≥ 90%. I/O (actions/queries/supabase) diuji E2E/pgTAP.
      include: [
        "src/features/**/{utils,rules,schemas,*-rules}.ts",
        "src/lib/{csv,xlsx,file-signature,format,errors,text,schedule,syllabus}.ts",
      ],
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 80 },
    },
  },
});
