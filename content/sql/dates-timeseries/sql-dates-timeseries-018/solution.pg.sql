WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
ytd AS (
  SELECT
    month_start,
    sum(orders) OVER (
      PARTITION BY extract(year FROM month_start)
      ORDER BY month_start
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS ytd_orders
  FROM monthly
)
SELECT
  to_char(c.month_start, 'YYYY-MM') AS month,
  c.ytd_orders,
  p.ytd_orders AS ytd_prior_year,
  round(100.0 * (c.ytd_orders - p.ytd_orders) / nullif(p.ytd_orders, 0), 2) AS ytd_yoy_pct
FROM ytd c
JOIN ytd p ON p.month_start = (c.month_start - interval '1 year')::date
WHERE c.month_start >= date '2025-01-01'
  AND c.month_start < date '2026-01-01';
