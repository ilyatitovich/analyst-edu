WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
)
SELECT
  formatDateTime(month_start, '%Y-%m') AS month,
  orders,
  round(100.0 * orders / sum(orders) OVER (), 2) AS pct_of_year
FROM monthly;
