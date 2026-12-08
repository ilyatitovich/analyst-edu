WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  INNER JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
)
SELECT
  a.variant,
  count() AS assigned,
  countIf(a.player_id IN (SELECT player_id FROM repeaters)) AS repeaters,
  round(100.0 * countIf(a.player_id IN (SELECT player_id FROM repeaters)) / count(), 2) AS conversion_pct
FROM ab_assignments a
WHERE a.experiment_id = 'welcome_bonus_v2'
GROUP BY a.variant
ORDER BY a.variant;
