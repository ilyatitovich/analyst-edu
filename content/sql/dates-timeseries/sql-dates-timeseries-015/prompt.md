For each calendar month in **2025**, compare completed-order count to the **average of the previous three months**.

Return columns:

- `month` — `YYYY-MM`
- `orders` — completed orders that month
- `avg_prior_3` — average of the three preceding months' completed counts, rounded to 2 decimals
- `vs_avg_pct` — `100 * (orders - avg_prior_3) / avg_prior_3`, rounded to 2 decimals

Use months before January 2025 when needed for the early-2025 averages. Row order does not matter.
