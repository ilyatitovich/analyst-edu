# Content

Curriculum lives here as YAML + Markdown/SQL files (content as code).

```
content/
  tracks.yaml                      # skill graph (CurriculumModule)
  metrics/<slug>.yaml              # metrics dictionary (~40 entries)
  sql/<skill>/theory.md            # skill theory page
  sql/<skill>/<task-id>/           # one directory per kata or project
    <task-id>.yaml
    prompt.md
    solution.pg.sql                # omitted for rubric projects
    solution.ch.sql
```

## SQL track (Phase 1)

13 skills from SELECT/WHERE through A/B test SQL. Target load:

- ~100 checked katas (Postgres + ClickHouse reference solutions)
- 2 projects with step katas + written rubric conclusion:
  - `proj-ecommerce-funnel` (funnel drop-off)
  - `proj-ab-readout` (mobile-game paywall experiment)

Each kata YAML may point at relative files for `prompt` and per-dialect `solution` entries. Projects use `kind: project` and `check.mode: rubric` for the overview; step katas are normal checked tasks named `…-s1` … `…-s4`.

## Commands

- `pnpm content:sync` validates YAML with Zod and upserts tracks, skills, tasks, datasets, and metrics into app-db.
- `pnpm content:validate-solutions` executes every non-rubric reference solution through the checker (visible dataset + `hidden_variants`).
