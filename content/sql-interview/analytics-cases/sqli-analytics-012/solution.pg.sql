WITH month_sessions AS (
  SELECT *
  FROM sessions
  WHERE started_at >= TIMESTAMP '2025-01-01'
    AND started_at < TIMESTAMP '2025-02-01'
),
daily AS (
  SELECT started_at::date AS day, count(DISTINCT user_id) AS dau
  FROM month_sessions
  GROUP BY 1
)
SELECT (SELECT avg(dau) FROM daily)
     / NULLIF((SELECT count(DISTINCT user_id) FROM month_sessions), 0) AS stickiness;
