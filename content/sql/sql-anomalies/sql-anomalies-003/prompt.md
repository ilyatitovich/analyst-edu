For each calendar day in **Q4 2025**, count **cancelled** orders. Compare to the **average cancelled-order count of the previous 7 calendar days** (use a date spine so missing days are 0).

Return days where `cancelled > 2.0 * avg_prior_7` (and `avg_prior_7` is not null — skip the first 7 spine days).

Columns:

- `day` — `YYYY-MM-DD`
- `cancelled`
- `avg_prior_7` — rounded to 2 decimals
- `ratio` — `cancelled / avg_prior_7`, rounded to 3 decimals

Row order does not matter.
