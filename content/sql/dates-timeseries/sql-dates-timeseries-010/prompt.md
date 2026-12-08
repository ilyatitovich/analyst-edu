Build a **base-period index** for completed orders in **2025**.

For each calendar month in 2025, count orders with `status = 'completed'`. Treat **January 2025** as the base period with index **100**.

Return columns:

- `month` — month as text `YYYY-MM`
- `orders` — completed order count that month
- `index_value` — `100 * orders / january_orders`, rounded to 2 decimals

Every 2025 month with completed orders should appear. Row order does not matter.
