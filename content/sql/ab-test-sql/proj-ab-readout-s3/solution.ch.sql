WITH assigned AS (
  SELECT variant, count() AS assigned
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
  GROUP BY variant
),
revenue AS (
  SELECT a.variant AS variant, sum(p.amount_usd) AS revenue_usd
  FROM ab_assignments AS a
  INNER JOIN purchases AS p ON p.install_id = a.install_id
  WHERE a.experiment_id = 'paywall_v3'
    AND p.is_refunded = 0
  GROUP BY a.variant
)
SELECT
  s.variant AS variant,
  s.assigned AS assigned,
  r.revenue_usd AS revenue_usd,
  round(toFloat64(r.revenue_usd) / s.assigned, 4) AS arpi_usd
FROM assigned AS s
INNER JOIN revenue AS r ON r.variant = s.variant
ORDER BY s.variant;
