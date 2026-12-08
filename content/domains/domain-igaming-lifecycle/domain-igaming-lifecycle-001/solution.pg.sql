WITH ftds AS (
  SELECT DISTINCT player_id
  FROM deposits
  WHERE is_first_deposit AND status = 'completed'
),
repeaters AS (
  SELECT DISTINCT d.player_id
  FROM deposits d
  JOIN ftds f ON f.player_id = d.player_id
  WHERE d.status = 'completed'
    AND NOT d.is_first_deposit
)
SELECT ROUND(
         100.0 * COUNT(*) FILTER (WHERE r.player_id IS NULL) / NULLIF(COUNT(*), 0),
         2
       ) AS one_and_done_pct
FROM ftds f
LEFT JOIN repeaters r ON r.player_id = f.player_id;
