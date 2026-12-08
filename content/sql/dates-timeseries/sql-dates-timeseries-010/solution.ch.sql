WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
),
base AS (
  SELECT orders AS jan_orders FROM monthly WHERE month_start = toDate('2025-01-01')
)
SELECT
  formatDateTime(m.month_start, '%Y-%m') AS month,
  m.orders,
  round(100.0 * m.orders / b.jan_orders, 2) AS index_value
FROM monthly m
CROSS JOIN base b;
