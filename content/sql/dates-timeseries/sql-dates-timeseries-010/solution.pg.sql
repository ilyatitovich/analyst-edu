WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
base AS (
  SELECT orders AS jan_orders FROM monthly WHERE month_start = date '2025-01-01'
)
SELECT
  to_char(m.month_start, 'YYYY-MM') AS month,
  m.orders,
  round(100.0 * m.orders / b.jan_orders, 2) AS index_value
FROM monthly m
CROSS JOIN base b;
