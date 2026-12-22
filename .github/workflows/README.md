# GitHub Actions workflows

Proof gates only — **no deploy from Actions**. Local ship is `bun run deploy`. Decision: [ADR 0006](../../docs/adr/0006-proof-ci-never-deploys.md). Pre-commit gates: [`lint-staged.config.ts`](../../lint-staged.config.ts).

Egress policy, its phases and who owns changes: [`egress-firewall.yaml`](../egress-firewall.yaml) and [`CODEOWNERS`](../CODEOWNERS). CODEOWNERS only enforces under a ruleset requiring Code Owners review, and the native firewall preview has no org-level ceiling, so that ruleset is the only control on the policy.

Open hardening work (Settings, ruleset, egress enforce) is tracked in GitHub issues, not here. Settings cannot be read from the repo; check them with `gh api repos/fringe4life/dollar-holler/actions/permissions` and `.../rulesets`.

Reference: [Hardening GitHub Actions Against Outside Threats](https://socket.dev/blog/hardening-github-actions-against-outside-threats).
