WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-12-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
)
SELECT
  formatDateTime(c.month_start, '%Y-%m') AS month,
  c.orders,
  p.orders AS orders_prior_month,
  round(100.0 * (toInt64(c.orders) - toInt64(p.orders)) / nullIf(toFloat64(p.orders), 0), 2) AS mom_pct
FROM monthly c
INNER JOIN monthly p ON p.month_start = addMonths(c.month_start, -1)
WHERE c.month_start >= toDate('2025-01-01')
  AND c.month_start < toDate('2026-01-01');
