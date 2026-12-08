WITH assigned AS (
  SELECT variant, count() AS assigned
  FROM ab_assignments
  WHERE experiment_id = 'welcome_bonus_v2'
  GROUP BY variant
),
dep AS (
  SELECT a.variant, sum(d.amount_usd) AS deposit_usd
  FROM ab_assignments a
  INNER JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
  GROUP BY a.variant
)
SELECT s.variant,
       s.assigned AS assigned,
       d.deposit_usd,
       round(d.deposit_usd / s.assigned, 4) AS deposit_per_assigned
FROM assigned s
INNER JOIN dep d ON d.variant = s.variant
ORDER BY s.variant;
