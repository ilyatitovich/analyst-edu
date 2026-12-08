SELECT COUNT(DISTINCT b.player_id)::bigint AS active_players
FROM bets b
JOIN players p ON p.player_id = b.player_id
WHERE NOT p.is_self_excluded;
