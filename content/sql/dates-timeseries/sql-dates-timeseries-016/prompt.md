For every calendar month in **2025**, compare **completed** order counts to the **previous calendar month** (use December 2024 for January 2025).

Return columns:

- `month` — 2025 month as `YYYY-MM`
- `orders` — completed orders in that month
- `orders_prior_month` — completed orders in the prior month
- `mom_pct` — `100 * (orders - orders_prior_month) / orders_prior_month`, rounded to 2 decimals

Assume every month in the range has at least one completed order. Row order does not matter.
