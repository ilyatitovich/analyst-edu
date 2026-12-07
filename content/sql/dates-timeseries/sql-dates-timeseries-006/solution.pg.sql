SELECT
  to_char(date_trunc('week', started_at), 'YYYY-MM-DD') AS week_start,
  count(*)::bigint AS sessions
FROM sessions
GROUP BY 1
ORDER BY 1;
