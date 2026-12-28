import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Agent.md §3 — TypeScript ketat
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-console": ["error", { allow: ["warn", "error"] }],

      // Skill.md §10 — aksesibilitas (plugin jsx-a11y sudah dimuat oleh eslint-config-next)
      "jsx-a11y/alt-text": "error",
      "jsx-a11y/anchor-is-valid": "error",
      "jsx-a11y/aria-props": "error",
      "jsx-a11y/aria-role": "error",
      "jsx-a11y/click-events-have-key-events": "error",
      "jsx-a11y/no-static-element-interactions": "error",
      "jsx-a11y/label-has-associated-control": "error",

      // Agent.md §2 & §0 — batas impor
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "lucide-react", message: "Gunakan @remixicon/react (Skill.md §6)." },
            { name: "framer-motion", message: "Gunakan paket `motion` — import dari 'motion/react'." },
          ],
          patterns: [
            {
              group: ["@/lib/supabase/admin", "**/lib/supabase/admin"],
              message: "Service role client hanya boleh dipakai di src/features/admin/** (Agent.md §2).",
            },
            {
              group: ["@/features/*/components/*"],
              message: "Jangan impor internal fitur lain; pindahkan ke src/components/shared.",
            },
          ],
        },
      ],
    },
  },
  {
    // Pengecualian sah untuk service role client
    files: ["src/features/admin/**", "src/lib/supabase/admin.ts", "scripts/**"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    // Komponen shadcn hasil generate: biarkan pola bawaan
    files: ["src/components/ui/**"],
    rules: { "@typescript-eslint/consistent-type-imports": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/types/database.types.ts",
    "coverage/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
