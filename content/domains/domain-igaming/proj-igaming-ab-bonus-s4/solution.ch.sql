WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  INNER JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
),
rates AS (
  SELECT
    a.variant,
    100.0 * countIf(a.player_id IN (SELECT player_id FROM repeaters)) / count() AS pct
  FROM ab_assignments a
  WHERE a.experiment_id = 'welcome_bonus_v2'
  GROUP BY a.variant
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
