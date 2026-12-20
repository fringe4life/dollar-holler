---
name: feature-blueprint
description: Feature naming and folder conventions for src/lib/features. Use when the user mentions a feature or when adding or changing code under src/lib/features.
---

# Feature conventions

**Source of truth:** Kody package `@fringe4life/feature-blueprint`.

Load the full skill (do not maintain a second full body in this repo):

```text
search({ entity: "package:@fringe4life/feature-blueprint#skills/feature-blueprint/SKILL.md" })
```

Edit conventions only on that package, then publish. Keep this file as a pointer: same `name` / `description` for local discovery; body stays a fetch instruction. After convention changes, refresh personal memory (`metaMemoryVerify` → `metaMemoryUpsert`, category `workflow`, tags `dollar-holler` `features`) so agents still load it when the user says “feature”.
