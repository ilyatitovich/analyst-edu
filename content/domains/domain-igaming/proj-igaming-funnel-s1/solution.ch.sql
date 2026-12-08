SELECT count() AS registered_players
FROM players
WHERE is_self_excluded = 0;
