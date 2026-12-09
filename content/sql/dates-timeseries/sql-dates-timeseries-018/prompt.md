For each calendar month in **2025**, compare **year-to-date** completed orders to **prior-year YTD** through the same calendar month in **2024**.

Example: for `2025-03`, compare Jan–Mar 2025 completed orders to Jan–Mar 2024 completed orders (not the full year 2024).

Return columns:

- `month` — 2025 month as `YYYY-MM`
- `ytd_orders` — completed orders from 1 January 2025 through that month
- `ytd_prior_year` — completed orders from 1 January 2024 through the same month in 2024
- `ytd_yoy_pct` — `100 * (ytd_orders - ytd_prior_year) / ytd_prior_year`, rounded to 2 decimals

Row order does not matter.
