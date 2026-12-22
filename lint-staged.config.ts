import type { Configuration } from "lint-staged";

/** Dummy literals in `.env.test` — no Bitwarden fetch (same as CI `VARLOCK_ENV=test`). */
process.env.VARLOCK_ENV = "test";

const config: Configuration = {
  "*.{js,ts,svelte}": [
    "eslint --fix --no-warn-ignored",
    "prettier --write --experimental-cli",
    // Function form: no staged filenames (project-wide). Array = sequential, no shell.
    () => ["svelte-kit sync", "svelte-check --tsgo --tsconfig ./tsconfig.json"],
  ],
  // Fast lockfile gate only — do not hang off the svelte-check path (#233).
  // `dedupe` rewrites bun.lock when ranges already allow collapsing versions; lint-staged re-stages it.
  "{package.json,bun.lock}": () => ["bun run dedupe", "bun run audit:deps"],
  "*.{json,md,yml,yaml,html}": "prettier --write --experimental-cli",
  "*.css": ["stylelint --fix", "prettier --write --experimental-cli"],
  // Theme and the inlined copy in the fallback page have to move together, so
  // both sides of the relationship trigger the check. Function form: no staged
  // filenames — the project-wide invariants are what matter here.
  "{src/error.html,theme/**/*.ts,panda.config.ts}": () => [
    "bun run check:tokens",
  ],
  // Any src file can reintroduce a retired spelling, so the scan is project-wide.
  "src/**/*.{ts,svelte,html,css}": () => [
    "bun run check:product-name",
    "bun run check:id-casts",
  ],
  // CSS allowlist + empty dump in app.css. Function form: no staged filenames.
  "{src/app.css,src/**/*.css,src/**/*.svelte,theme/**/*.ts,panda.config.ts}":
    () => ["bun run check:css-pipeline"],
  "{DESIGN,README,CONTRIBUTING}.md": () => ["bun run check:doc-length"],
  // `[value]` hides from svelte-check, so escapes need their own text scan.
  "{src/**/*.{ts,svelte},theme/**/*.ts,panda.config.ts}": () => [
    "bun run check:escapes",
  ],
};

export default config;
