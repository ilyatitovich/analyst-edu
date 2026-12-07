WITH cohort AS (
  SELECT user_id, signup_at::date + 7 AS d7
  FROM users
  WHERE signup_at >= '2025-01-01'
    AND signup_at < '2025-07-01'
),
session_days AS (
  SELECT DISTINCT user_id, started_at::date AS day
  FROM sessions
),
retained AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN session_days sd ON sd.user_id = c.user_id AND sd.day = c.d7
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM retained)::bigint AS retained_d7,
  round(100.0 * (SELECT count(*) FROM retained) / (SELECT count(*) FROM cohort), 2) AS retention_pct;
