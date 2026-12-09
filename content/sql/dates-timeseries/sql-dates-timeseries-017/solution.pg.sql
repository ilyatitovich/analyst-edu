WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
)
SELECT
  to_char(month_start, 'YYYY-MM') AS month,
  orders AS month_orders,
  sum(orders) OVER (
    ORDER BY month_start
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS ytd_orders
FROM monthly;
