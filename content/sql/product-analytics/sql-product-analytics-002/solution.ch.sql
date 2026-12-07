SELECT
  formatDateTime(toStartOfMonth(started_at), '%Y-%m') AS month,
  uniqExact(user_id) AS mau
FROM sessions
GROUP BY month
ORDER BY month;
