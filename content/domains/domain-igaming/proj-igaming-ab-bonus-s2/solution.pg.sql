WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
)
SELECT
  a.variant,
  count(*)::bigint AS assigned,
  count(*) FILTER (WHERE r.player_id IS NOT NULL)::bigint AS repeaters,
  round(100.0 * count(*) FILTER (WHERE r.player_id IS NOT NULL) / count(*), 2) AS conversion_pct
FROM ab_assignments a
LEFT JOIN repeaters r ON r.player_id = a.player_id
WHERE a.experiment_id = 'welcome_bonus_v2'
GROUP BY a.variant
ORDER BY a.variant;
