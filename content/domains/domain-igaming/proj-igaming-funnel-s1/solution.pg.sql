SELECT COUNT(*)::bigint AS registered_players
FROM players
WHERE NOT is_self_excluded;
