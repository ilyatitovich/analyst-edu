Compare **completed** order counts **year over year** for every calendar month in **2025**.

For each 2025 month, find the completed-order count in the **same calendar month of 2024**.

Return columns:

- `month` — 2025 month as `YYYY-MM`
- `orders` — completed orders in that 2025 month
- `orders_prior_year` — completed orders in the matching 2024 month
- `yoy_pct` — `100 * (orders - orders_prior_year) / orders_prior_year`, rounded to 2 decimals

Assume both years have every month present for completed orders. Row order does not matter.
