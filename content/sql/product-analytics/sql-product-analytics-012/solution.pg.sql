WITH firsts AS (
  SELECT user_id, min(ordered_at::date) AS first_day
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
),
cohort AS (
  SELECT user_id, first_day
  FROM firsts
  WHERE first_day >= date '2025-01-01' AND first_day < date '2025-04-01'
),
session_days AS (
  SELECT DISTINCT user_id, started_at::date AS day FROM sessions
),
retained AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN session_days sd ON sd.user_id = c.user_id AND sd.day = c.first_day + 30
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM retained)::bigint AS retained_d30,
  round(100.0 * (SELECT count(*) FROM retained) / (SELECT count(*) FROM cohort), 2) AS retention_pct;
