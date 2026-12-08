# Replicate a role track (wave 2)

Product Analyst (`content/paths/product.yaml`) is the gold-standard **block** career track. Use this checklist to clone it for BI, Data, Marketing, or Financial.

## 1. Curriculum YAML

1. Copy `content/paths/product.yaml` → `content/paths/<role>.yaml`.
2. Update `slug`, `title`, `description`, competency weights, and block titles.
3. Keep the shared foundation blocks where possible:
   - SQL, Python, Statistics, Metrics & A/B, Visualization
4. Swap the role-specific ending:
   - Product craft → `role-<role>` skill + `path-<role>-exam-craft`
   - Portfolio tasks → role notebook + 2 projects/cases
   - Capstone → role mock exam
5. Leave flat `items: []` when using `blocks`.
6. Do **not** let `scripts/platform-content/generate.mjs` overwrite block tracks — Product and wave-2 roles (`bi`, `data`, `marketing`, `financial`) are hand-maintained; use `role-track.mjs` for craft/capstone/spreadsheets exams.

## 2. Block exit exams

1. Add exam quizzes + a mock under `content/roles/<role>/` (see `scripts/platform-content/product-track.mjs`).
2. Slugs should match `assessment:` refs in the path YAML (`path-<role>-exam-<block>`).
3. Pass threshold is `BLOCK_ASSESSMENT_PASS_SCORE` (0.7) in `@analyst-edu/shared`.

## 3. Gap-fill skills (only if thin)

- Statistics: `distributions-sampling`, `hypothesis-confidence`
- Metrics: `metrics-fundamentals` (under A/B testing track)
- Role craft: existing `role-<role>` skill; set `mastery_required` if you do not want full mastery of every quiz

## 4. Sync & verify

```bash
pnpm --filter api exec prisma migrate deploy
pnpm content:sync   # or your repo’s sync script
```

Smoke test:

1. Open `/paths/<role>` → Start track
2. Open block 1 → skills unlock exam after mastery
3. Finish mock ≥70% → next block unlocks
4. Portfolio publish → profile shows artifacts → capstone unlocks

## 5. UI

No new pages required — `PathDetailPage` / `PathBlockPage` already render any path with `blocks`.
Dashboard shows `hasBlocks` when the path has synced blocks.
