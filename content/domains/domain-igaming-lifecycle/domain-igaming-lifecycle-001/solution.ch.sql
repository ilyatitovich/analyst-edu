WITH ftds AS (
  SELECT DISTINCT player_id
  FROM deposits
  WHERE is_first_deposit = 1 AND status = 'completed'
),
repeaters AS (
  SELECT DISTINCT d.player_id
  FROM deposits d
  INNER JOIN ftds f ON f.player_id = d.player_id
  WHERE d.status = 'completed'
    AND d.is_first_deposit = 0
)
SELECT round(
         100.0 * countIf(f.player_id NOT IN (SELECT player_id FROM repeaters)) / nullIf(count(), 0),
         2
       ) AS one_and_done_pct
FROM ftds f;
