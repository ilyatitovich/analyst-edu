SELECT uniqExact(p.player_id) AS ftd_players
FROM players p
INNER JOIN deposits d ON d.player_id = p.player_id
WHERE p.is_self_excluded = 0
  AND d.is_first_deposit = 1
  AND d.status = 'completed';
