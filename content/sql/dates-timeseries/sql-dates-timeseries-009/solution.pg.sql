WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
daily AS (
  SELECT ordered_at::date AS d, count(*)::bigint AS cancelled_orders
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
)
SELECT
  to_char(c.d, 'YYYY-MM-DD') AS day,
  COALESCE(daily.cancelled_orders, 0) AS cancelled_orders
FROM calendar c
LEFT JOIN daily ON daily.d = c.d;
