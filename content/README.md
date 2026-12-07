# Content

Curriculum lives here as YAML + Markdown/SQL files (content as code).

```
content/
  sql/<skill>/<task-id>.yaml
  metrics/<slug>.yaml          # phase 1 metrics dictionary
  tracks.yaml                  # skill graph (CurriculumModule)
```

Each SQL task YAML may point at relative files for `prompt` and per-dialect `solution` entries.

- `pnpm content:sync` validates YAML with Zod and upserts tracks, skills, tasks, datasets, and metrics into app-db.
- `pnpm content:validate-solutions` executes every reference solution through the checker (visible dataset + `hidden_variants`).
