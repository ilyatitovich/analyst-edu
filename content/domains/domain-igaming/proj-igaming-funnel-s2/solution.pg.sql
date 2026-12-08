SELECT COUNT(DISTINCT p.player_id)::bigint AS ftd_players
FROM players p
JOIN deposits d ON d.player_id = p.player_id
WHERE NOT p.is_self_excluded
  AND d.is_first_deposit
  AND d.status = 'completed';
