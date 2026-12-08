WITH completed AS (
  SELECT
    d.player_id,
    d.deposited_at,
    row_number() OVER (PARTITION BY d.player_id ORDER BY d.deposited_at) AS rn
  FROM deposits d
  INNER JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND p.is_self_excluded = 0
),
gaps AS (
  SELECT c1.player_id
  FROM completed c1
  INNER JOIN completed c2
    ON c1.player_id = c2.player_id
   AND c2.rn = c1.rn + 1
  WHERE dateDiff('day', c1.deposited_at, c2.deposited_at) >= 30
)
SELECT uniqExact(player_id) AS reactivated_players
FROM gaps;
