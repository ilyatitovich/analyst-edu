WITH cohort AS (
  SELECT user_id, toDate(signup_at) + 7 AS d7
  FROM users
  WHERE signup_at >= '2025-01-01'
    AND signup_at < '2025-07-01'
),
session_days AS (
  SELECT DISTINCT user_id, toDate(started_at) AS day
  FROM sessions
),
retained AS (
  SELECT DISTINCT c.user_id AS user_id
  FROM cohort AS c
  INNER JOIN session_days AS sd ON sd.user_id = c.user_id AND sd.day = c.d7
)
SELECT
  (SELECT count() FROM cohort) AS cohort_size,
  (SELECT count() FROM retained) AS retained_d7,
  round(100.0 * (SELECT count() FROM retained) / (SELECT count() FROM cohort), 2) AS retention_pct;
