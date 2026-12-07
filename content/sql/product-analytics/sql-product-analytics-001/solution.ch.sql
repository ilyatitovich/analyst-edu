SELECT
  formatDateTime(toStartOfDay(started_at), '%Y-%m-%d') AS day,
  uniqExact(user_id) AS dau
FROM sessions
WHERE started_at >= '2025-01-01'
  AND started_at < '2025-02-01'
GROUP BY day
ORDER BY day;
