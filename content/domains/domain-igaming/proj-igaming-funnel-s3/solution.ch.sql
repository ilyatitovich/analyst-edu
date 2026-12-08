WITH ftds AS (
  SELECT DISTINCT p.player_id
  FROM players p
  INNER JOIN deposits d ON d.player_id = p.player_id
  WHERE p.is_self_excluded = 0
    AND d.is_first_deposit = 1
    AND d.status = 'completed'
)
SELECT uniqExact(f.player_id) AS repeat_depositors
FROM ftds f
INNER JOIN deposits d ON d.player_id = f.player_id
WHERE d.status = 'completed'
  AND d.is_first_deposit = 0;
