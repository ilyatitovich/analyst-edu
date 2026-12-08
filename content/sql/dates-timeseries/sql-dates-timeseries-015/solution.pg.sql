WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
scored AS (
  SELECT
    month_start,
    orders,
    avg(orders) OVER (
      ORDER BY month_start
      ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING
    ) AS avg_prior_3
  FROM monthly
)
SELECT
  to_char(month_start, 'YYYY-MM') AS month,
  orders,
  round(avg_prior_3::numeric, 2) AS avg_prior_3,
  round(100.0 * (orders - avg_prior_3) / nullif(avg_prior_3, 0), 2) AS vs_avg_pct
FROM scored
WHERE month_start >= date '2025-01-01'
  AND month_start < date '2026-01-01';
