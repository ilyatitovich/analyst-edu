WITH ftds AS (
  SELECT DISTINCT p.player_id
  FROM players p
  JOIN deposits d ON d.player_id = p.player_id
  WHERE NOT p.is_self_excluded
    AND d.is_first_deposit
    AND d.status = 'completed'
)
SELECT COUNT(DISTINCT f.player_id)::bigint AS repeat_depositors
FROM ftds f
JOIN deposits d ON d.player_id = f.player_id
WHERE d.status = 'completed'
  AND NOT d.is_first_deposit;
