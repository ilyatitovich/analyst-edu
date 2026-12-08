WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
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
  formatDateTime(month_start, '%Y-%m') AS month,
  orders,
  round(avg_prior_3, 2) AS avg_prior_3,
  round(100.0 * (toFloat64(orders) - avg_prior_3) / nullIf(avg_prior_3, 0), 2) AS vs_avg_pct
FROM scored
WHERE month_start >= toDate('2025-01-01')
  AND month_start < toDate('2026-01-01');
