SELECT
  user_id,
  formatDateTime(toStartOfDay(started_at), '%Y-%m-%d') AS session_day,
  count() AS sessions
FROM sessions
WHERE started_at >= '2025-01-01'
  AND started_at < '2026-01-01'
GROUP BY user_id, session_day
HAVING count() >= 2
ORDER BY user_id, session_day;
