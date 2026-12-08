WITH completed AS (
  SELECT
    d.player_id,
    d.deposited_at,
    ROW_NUMBER() OVER (PARTITION BY d.player_id ORDER BY d.deposited_at) AS rn
  FROM deposits d
  JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND NOT p.is_self_excluded
),
gaps AS (
  SELECT c1.player_id
  FROM completed c1
  JOIN completed c2
    ON c1.player_id = c2.player_id
   AND c2.rn = c1.rn + 1
  WHERE (c2.deposited_at::date - c1.deposited_at::date) >= 30
)
SELECT COUNT(DISTINCT player_id)::bigint AS reactivated_players
FROM gaps;
