Build a **continuous daily series** of cancelled orders for **Q4 2025** (2025-10-01 through 2025-12-31 inclusive).

For every calendar day in that range, return how many orders had `status = 'cancelled'` on that UTC day.

Days with no cancelled orders must still appear with `0` — a plain `GROUP BY` is not enough; use a date spine (calendar) and `LEFT JOIN` the counts.

Return columns:

- `day` — day as text in `YYYY-MM-DD` format
- `cancelled_orders` — integer count (use 0 when missing)

Row order does not matter.
