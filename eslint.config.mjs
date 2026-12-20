import js from "@eslint/js";
import panda from "@pandacss/eslint-plugin";
import eslintConfigPrettier from "eslint-config-prettier";
import { defineConfig } from "eslint/config";
import svelte from "eslint-plugin-svelte";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      ".svelte-kit/**",
      "build/**",
      ".vercel/**",
      ".wrangler/**",
      "dist/**",
      "node_modules/**",
      "styled-system/**",
      ".cursor/hooks/**",
      "**/*.css",
      "src/env-varlock.d.ts",
      "docs/**",
      "**/*.md",
    ],
  },
  {
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      ...svelte.configs.recommended,
      eslintConfigPrettier,
      ...svelte.configs.prettier,
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    settings: {
      svelte: {
        compileOptions: {
          postcss: {
            configFilePath: "./postcss.config.cjs",
          },
        },
      },
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: [".svelte"],
        parser: tseslint.parser,
      },
    },
  },
  {
    files: ["**/*.svelte"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          message:
            "Do not use Svelte <style> blocks. Styles go through Panda (css()/cva, feature styles.ts, or theme/global-styles.ts).",
          selector: "SvelteStyleElement",
        },
      ],
      "svelte/no-restricted-html-elements": [
        "error",
        {
          elements: ["style"],
          message:
            "Do not use <style> elements. Nested tags are unscoped; component stylesheets skip Panda. Use Panda instead.",
        },
      ],
    },
  },
  {
    files: ["**/*.{js,ts,svelte}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              message:
                "CSS imports are limited to src/app.css from the root layout and src/lib/fonts/ from the files that load those faces. Other styles go through Panda.",
              regex: "\\.css$",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/routes/+layout.svelte"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              message: "Root layout may import only ../app.css.",
              regex: "^(?!\\.\\./app\\.css$).*\\.css$",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "src/routes/+page.svelte",
      "src/lib/features/pagination/components/BlankState.svelte",
      "src/lib/features/pagination/components/NoSearchResults.svelte",
      "src/lib/features/clients/components/ClientInvoiceOverview.svelte",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              message: "This file may import only #lib/fonts/kalam.css.",
              regex: "^(?!#lib/fonts/kalam\\.css$).*\\.css$",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/components/primitives/money/money.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              message: "Money may import only #lib/fonts/money/money.css.",
              regex: "^(?!#lib/fonts/money/money\\.css$).*\\.css$",
            },
          ],
        },
      ],
    },
  },
  await panda.configs.recommended({
    configPath: "./panda.config.ts",
    files: ["**/*.{ts,js,svelte}"],
  }),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
    },
  }
);
