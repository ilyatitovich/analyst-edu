WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
)
SELECT
  formatDateTime(c.month_start, '%Y-%m') AS month,
  c.orders,
  p.orders AS same_month_ly,
  round(toFloat64(c.orders) / nullIf(toFloat64(p.orders), 0), 3) AS ratio
FROM monthly c
JOIN monthly p ON p.month_start = addMonths(c.month_start, -12)
WHERE c.month_start >= toDate('2025-01-01')
  AND c.month_start < toDate('2026-01-01');
