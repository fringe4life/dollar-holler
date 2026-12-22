# Fallow in Cursor

Wiring this tree cannot show from `package.json` alone.

- **stdio** is `node` plus a local `node_modules/.bin/*-mcp` in `args`. `bun x` loads Varlock via `bunfig.toml` and can hang. `npx -y` ignores the pin. The workspace path has a space, so the binary stays in `args`, never in `command`.
- **svelte-devtools** is HTTP at `localhost:5173/__svelte-devtools/mcp`. Its `x-svelte-devtools-token` is printed when `bun run dev` starts and rotates each restart.
- **Kombai** reads [`.kombai/mcp.json`](../../.kombai/mcp.json): the same Panda and Fallow stdio servers. The rest of `.kombai/` is gitignored.
- **Do not run** `fallow agent install --harness cursor`. It would append a task-map to `AGENTS.md` and rewrite MCP toward `npx`.
- **`bun run fallow:prepare`** before analysis: `styled-system/` is gitignored. The skill at `.agents/skills/fallow` points at the installed package.

Tracked config: [`.cursor/mcp.json`](../../.cursor/mcp.json), [`.cursor/hooks.json`](../../.cursor/hooks.json). Tool lists live on the MCP servers.
