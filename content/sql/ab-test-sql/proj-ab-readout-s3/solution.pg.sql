WITH assigned AS (
  SELECT variant, count(*) AS assigned
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
  GROUP BY variant
),
revenue AS (
  SELECT a.variant, sum(p.amount_usd) AS revenue_usd
  FROM ab_assignments a
  JOIN purchases p ON p.install_id = a.install_id
  WHERE a.experiment_id = 'paywall_v3'
    AND NOT p.is_refunded
  GROUP BY a.variant
)
SELECT
  s.variant,
  s.assigned::bigint AS assigned,
  r.revenue_usd,
  round(r.revenue_usd / s.assigned, 4) AS arpi_usd
FROM assigned s
JOIN revenue r ON r.variant = s.variant
ORDER BY s.variant;
