Show how COUNT(*) and COUNT(column) differ on a nullable column.

Return a single row with columns:

- `total_sessions` — all rows in `sessions`
- `sessions_with_end` — rows where `ended_at` is not NULL (use `COUNT(ended_at)`)
- `missing_end` — `total_sessions - sessions_with_end`
