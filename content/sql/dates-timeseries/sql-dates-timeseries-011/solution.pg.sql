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
  orders,
  round(100.0 * orders / sum(orders) OVER (), 2) AS pct_of_year
FROM monthly;
