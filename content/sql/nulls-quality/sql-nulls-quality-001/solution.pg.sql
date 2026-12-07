SELECT count(*)::bigint AS n
FROM sessions
WHERE ended_at IS NULL;
