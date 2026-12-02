# Issue tracker: GitHub

Issues and specs live in **this repo's** GitHub Issues (`gh` inside the clone). Confirm the target with `gh repo view --json nameWithOwner` before the first create of a session if the clone might be a fork (upstream default).

## Conventions

- **Parent / child**: prefer GitHub sub-issues. Fallback: `Part of #<parent>` at the top of the child body (and a task-list entry on the parent when wayfinding).
- **Blocking**: prefer native issue dependencies. Fallback: `Blocked by: #<n>, #<n>` at the top of the child body. Unblocked = every blocker closed.
- **Close**: comment the reason, then close (a `--comment` on an already-closed issue drops the comment).

## Pull requests as a triage surface

**PRs as a request surface: no.**

## Wayfinding

`/wayfinder` uses one **map** issue (`wayfinder:map`: Notes / Decisions-so-far / Fog) and **child** tickets (`wayfinder:<type>` = `research` | `prototype` | `grilling` | `task`).

- **Frontier**: map's open children with no open blocker and no assignee; first in map order wins.
- **Claim**: assign `@me` (session's first write).
- **Resolve**: comment the answer, close, append a context pointer (gist + link) to the map's Decisions-so-far.
