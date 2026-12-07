WITH buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = 0
),
rates AS (
  SELECT
    variant,
    100.0 * countIf(install_id IN (SELECT install_id FROM buyers)) / count() AS pct
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
  GROUP BY variant
),
pivoted AS (
  SELECT
    maxIf(pct, variant = 'control') AS c_pct,
    maxIf(pct, variant = 'treatment') AS t_pct
  FROM rates
)
SELECT
  round(c_pct, 2) AS control_pct,
  round(t_pct, 2) AS treatment_pct,
  round(t_pct - c_pct, 2) AS abs_lift_pp,
  round(100.0 * (t_pct - c_pct) / nullIf(c_pct, 0), 2) AS rel_lift_pct
FROM pivoted;
