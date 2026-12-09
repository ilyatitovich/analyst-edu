WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-12-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
)
SELECT
  to_char(c.month_start, 'YYYY-MM') AS month,
  c.orders,
  p.orders AS orders_prior_month,
  round(100.0 * (c.orders - p.orders) / nullif(p.orders, 0), 2) AS mom_pct
FROM monthly c
JOIN monthly p ON p.month_start = (c.month_start - interval '1 month')::date
WHERE c.month_start >= date '2025-01-01'
  AND c.month_start < date '2026-01-01';
