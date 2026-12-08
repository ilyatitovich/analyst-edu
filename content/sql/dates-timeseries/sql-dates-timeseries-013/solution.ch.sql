WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
daily AS (
  SELECT toDate(ordered_at) AS d, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY d
),
filled AS (
  SELECT c.d, coalesce(daily.orders, 0) AS orders
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
)
SELECT
  formatDateTime(d, '%Y-%m-%d') AS day,
  orders,
  sum(orders) OVER (
    ORDER BY d
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS rolling_7
FROM filled;
