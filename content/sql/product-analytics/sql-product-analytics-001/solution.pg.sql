SELECT
  to_char(date_trunc('day', started_at), 'YYYY-MM-DD') AS day,
  count(DISTINCT user_id)::bigint AS dau
FROM sessions
WHERE started_at >= '2025-01-01'
  AND started_at < '2025-02-01'
GROUP BY 1
ORDER BY 1;
