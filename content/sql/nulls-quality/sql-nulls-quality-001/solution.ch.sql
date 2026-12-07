SELECT count() AS n
FROM sessions
WHERE ended_at IS NULL;
