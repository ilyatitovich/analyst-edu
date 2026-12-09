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
  orders AS month_orders,
  sum(orders) OVER (
    ORDER BY month_start
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS ytd_orders
FROM monthly;
