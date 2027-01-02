# Release radar

After a merged Dependabot PR, scan direct version increases for adoption ideas. Dependency upgrades handle safe bumps and deprecation audits cover removals. No model calls. Each bump with findings gets a checklist unless its title is already open. **Create the missing `needs-guidance` label in this repo before rollout.**

```sh
bun run radar:scan --from-ref HEAD^ --to-ref HEAD
bun run radar:scan --package fallow --from 4.1.0 --to 4.3.0 --notes-dir docs/agents/release-radar-fixtures
```

Repeat package triples as needed. Use `--json findings.json` for full lines and `--md summary.md` for counts and sample identifiers. Offline files use `name-version.md` (drop leading @ and replace / with -). Online scans use npm and GitHub (`GITHUB_TOKEN` optional). Class priority is lint-rule, promoted, flag, config. Stack mentions override heading context. Panda packages supply a default pandacss tag.

Optional `docs/agents/release-radar.json` takes `version: 1`, additional `synonyms` (class to phrase array), `stackTags` (package to tag), `foreignTags` and `watch` arrays, and `ignore.packages` and `ignore.lines` arrays (exact packages and case-insensitive regexes). Explicit package runs also scan watched packages through their newest published version, including that release when current.

Add a verbatim excerpt and matching `.expected.json` under `release-radar-fixtures/`. Record the stack, useful lines in `mustFind` and noise in `mustNot`. Reproduce a miss with `bun test scripts/release-radar`, then widen synonyms or ignore noise and rerun.

Close adopted issues with `radar:adopted` and noise with `radar:noise`. Accepted findings go to `codex-dispatch --batch` later.
