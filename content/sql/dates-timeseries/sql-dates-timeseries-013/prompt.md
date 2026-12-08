For **Q4 2025** (2025-10-01 through 2025-12-31), build a **calendar-aware 7-day rolling sum** of completed orders.

Steps:

1. Include **every calendar day** in the range (days with no completed orders count as 0).
2. For each day, `rolling_7` is the sum of completed orders over that day and the previous 6 calendar days.

Return columns:

- `day` — `YYYY-MM-DD`
- `orders` — completed orders that day (0 if none)
- `rolling_7` — 7-day rolling sum (shorter near the start of the spine)

Row order does not matter.
