**Survivorship** asks whether someone is still around *through* a horizon, not only on an exact day.

Cohort: users whose `signup_at` is in **H1 2025** (2025-01-01 up to but not including 2025-07-01).

A user **survives to day 30** if they have at least one session on a UTC calendar day **on or after** `signup_day + 30`.

Return one row:

- `cohort_size`
- `survived_d30`
- `survivorship_pct` — `100 * survived_d30 / cohort_size`, rounded to 2 decimals
