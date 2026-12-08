Define cohorts by **first completed purchase**, not signup.

Users whose first `status = 'completed'` order day is in **Q1 2025**. A user is retained on day 30 if they have a session on the UTC day exactly 30 days after that first purchase day.

Return one row:

- `cohort_size`
- `retained_d30`
- `retention_pct` — rounded to 2 decimals
