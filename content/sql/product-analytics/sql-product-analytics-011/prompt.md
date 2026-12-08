Build a **sparse retention grid** for users who signed up in **January or February 2025**.

Cohort key: signup month (`YYYY-MM`). Periods: `0, 1, 2, 3` where period `n` means activity on the UTC day exactly `7 * n` days after the signup day (period 0 = signup day).

For every (cohort_month, period) pair — including pairs with **zero** retained users — return:

- `cohort_month`
- `period`
- `cohort_size`
- `retained`
- `retention_pct` — `100 * retained / cohort_size`, rounded to 2 decimals (0 when cohort_size > 0 and retained = 0)

Row order does not matter.
