WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
daily AS (
  SELECT ordered_at::date AS d, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
filled AS (
  SELECT c.d, coalesce(daily.orders, 0)::bigint AS orders
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
)
SELECT
  to_char(d, 'YYYY-MM-DD') AS day,
  orders,
  sum(orders) OVER (
    ORDER BY d
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  )::bigint AS rolling_7
FROM filled;
