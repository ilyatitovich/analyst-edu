WITH cohort AS (
  SELECT user_id, signup_at::date AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-07-01'
),
survived AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN sessions s ON s.user_id = c.user_id
    AND s.started_at::date >= c.signup_day + 30
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM survived)::bigint AS survived_d30,
  round(100.0 * (SELECT count(*) FROM survived) / (SELECT count(*) FROM cohort), 2) AS survivorship_pct;
