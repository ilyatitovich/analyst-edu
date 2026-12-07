Simplified **D7 retention**. The cohort is every user whose `signup_at` is in **H1 2025** (2025-01-01 up to but not including 2025-07-01).

A user is *retained on day 7* if they have at least one session whose UTC calendar day is exactly **7 days after** the UTC calendar day of their signup.

Return a single row with columns:

- `cohort_size` — users in the cohort
- `retained_d7` — cohort users retained on day 7
- `retention_pct` — `100 * retained_d7 / cohort_size`, rounded to 2 decimals
