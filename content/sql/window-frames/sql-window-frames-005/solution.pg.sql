WITH daily AS (
  SELECT
    DATE(started_at) AS session_date,
    COUNT(*)::bigint AS session_count
  FROM sessions
  GROUP BY DATE(started_at)
)
SELECT
  session_date,
  session_count,
  session_count - LAG(session_count, 1, session_count) OVER (ORDER BY session_date) AS day_over_day_change
FROM daily;
