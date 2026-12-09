WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
),
ytd AS (
  SELECT
    month_start,
    sum(orders) OVER (
      PARTITION BY toYear(month_start)
      ORDER BY month_start
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS ytd_orders
  FROM monthly
)
SELECT
  formatDateTime(c.month_start, '%Y-%m') AS month,
  c.ytd_orders,
  p.ytd_orders AS ytd_prior_year,
  round(
    100.0 * (toInt64(c.ytd_orders) - toInt64(p.ytd_orders))
      / nullIf(toFloat64(p.ytd_orders), 0),
    2
  ) AS ytd_yoy_pct
FROM ytd c
INNER JOIN ytd p ON p.month_start = addMonths(c.month_start, -12)
WHERE c.month_start >= toDate('2025-01-01')
  AND c.month_start < toDate('2026-01-01');
