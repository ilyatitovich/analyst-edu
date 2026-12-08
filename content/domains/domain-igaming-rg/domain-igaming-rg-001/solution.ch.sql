SELECT uniqExact(b.player_id) AS active_players
FROM bets b
INNER JOIN players p ON p.player_id = b.player_id
WHERE p.is_self_excluded = 0;
