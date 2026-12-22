/**
 * `@typescript-eslint/no-deprecated` alone. Type-aware, so about ten times
 * slower than `bun run lint` and needs a raised heap: CI-only, via
 * `bun run lint:deprecated`.
 */
import { defineConfig } from "eslint/config";
import svelte from "eslint-plugin-svelte";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: ["src/env-varlock.d.ts"] },
  // Disables for rules this config does not load are not stale.
  { linterOptions: { reportUnusedDisableDirectives: "off" } },
  {
    files: ["src/**/*.ts", "src/**/*.svelte"],
    extends: [tseslint.configs.base, svelte.configs.base],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: [".svelte"],
        parser: tseslint.parser,
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-deprecated": "error",
    },
  }
);
