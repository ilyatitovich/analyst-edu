SELECT
  to_char(date_trunc('month', started_at), 'YYYY-MM') AS month,
  count(DISTINCT user_id)::bigint AS mau
FROM sessions
GROUP BY 1
ORDER BY 1;
