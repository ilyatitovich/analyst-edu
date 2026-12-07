SELECT
  user_id,
  to_char(date_trunc('day', started_at), 'YYYY-MM-DD') AS session_day,
  count(*)::bigint AS sessions
FROM sessions
WHERE started_at >= '2025-01-01'
  AND started_at < '2026-01-01'
GROUP BY 1, 2
HAVING count(*) >= 2
ORDER BY 1, 2;
