WITH cohort AS (
  SELECT user_id, toDate(signup_at) AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-07-01'
),
survived AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN sessions s ON s.user_id = c.user_id
    AND toDate(s.started_at) >= c.signup_day + 30
)
SELECT
  (SELECT count() FROM cohort) AS cohort_size,
  (SELECT count() FROM survived) AS survived_d30,
  round(100.0 * (SELECT count() FROM survived) / (SELECT count() FROM cohort), 2) AS survivorship_pct;
