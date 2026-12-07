SELECT
  formatDateTime(toStartOfWeek(started_at, 1), '%Y-%m-%d') AS week_start,
  count() AS sessions
FROM sessions
GROUP BY week_start
ORDER BY week_start;
