WITH buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE NOT is_refunded
),
rates AS (
  SELECT
    a.variant,
    100.0 * count(*) FILTER (WHERE a.install_id IN (SELECT install_id FROM buyers)) / count(*) AS pct
  FROM ab_assignments a
  WHERE a.experiment_id = 'paywall_v3'
  GROUP BY a.variant
),
pivoted AS (
  SELECT
    max(pct) FILTER (WHERE variant = 'control') AS c_pct,
    max(pct) FILTER (WHERE variant = 'treatment') AS t_pct
  FROM rates
)
SELECT
  round(c_pct, 2) AS control_pct,
  round(t_pct, 2) AS treatment_pct,
  round(t_pct - c_pct, 2) AS abs_lift_pp,
  round(100.0 * (t_pct - c_pct) / nullif(c_pct, 0), 2) AS rel_lift_pct
FROM pivoted;
