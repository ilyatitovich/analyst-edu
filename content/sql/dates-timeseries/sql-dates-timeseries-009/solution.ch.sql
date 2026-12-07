WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
daily AS (
  SELECT toDate(ordered_at) AS d, count() AS cancelled_orders
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY d
)
SELECT
  formatDateTime(c.d, '%Y-%m-%d') AS day,
  COALESCE(daily.cancelled_orders, 0) AS cancelled_orders
FROM calendar c
LEFT JOIN daily ON daily.d = c.d;
