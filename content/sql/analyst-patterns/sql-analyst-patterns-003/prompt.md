For **January 2025** (`ordered_at` from 2025-01-01 up to but not including 2025-02-01), compute daily GMV and its running total. GMV is `SUM(quantity * unit_price)` over order lines of orders in **any status**.

Return columns:

- `order_day` — day as text in `YYYY-MM-DD` format
- `daily_gmv` — GMV of that day
- `running_gmv` — cumulative GMV from 1 January through that day

Row order does not matter.
