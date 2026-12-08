WITH cohort AS (
  SELECT user_id, date_trunc('month', signup_at)::date AS cohort_month, signup_at::date AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-03-01'
),
sizes AS (
  SELECT cohort_month, count(*)::bigint AS cohort_size FROM cohort GROUP BY 1
),
periods AS (
  SELECT generate_series(0, 3) AS period
),
grid AS (
  SELECT s.cohort_month, s.cohort_size, p.period
  FROM sizes s CROSS JOIN periods p
),
session_days AS (
  SELECT DISTINCT user_id, started_at::date AS day FROM sessions
),
retained AS (
  SELECT c.cohort_month, p.period, count(DISTINCT c.user_id)::bigint AS retained
  FROM cohort c
  CROSS JOIN periods p
  JOIN session_days sd
    ON sd.user_id = c.user_id
   AND sd.day = c.signup_day + (7 * p.period)
  GROUP BY c.cohort_month, p.period
)
SELECT
  to_char(g.cohort_month, 'YYYY-MM') AS cohort_month,
  g.period,
  g.cohort_size,
  coalesce(r.retained, 0)::bigint AS retained,
  round(100.0 * coalesce(r.retained, 0) / g.cohort_size, 2) AS retention_pct
FROM grid g
LEFT JOIN retained r
  ON r.cohort_month = g.cohort_month AND r.period = g.period;
