WITH base AS (
  SELECT u.user_id,
         date_trunc('week', u.signup_at)::date AS cohort_week,
         u.signup_at,
         EXISTS (
           SELECT 1 FROM sessions s
           WHERE s.user_id = u.user_id
             AND s.started_at >= u.signup_at
             AND s.started_at < u.signup_at + INTERVAL '7 days'
         ) AS retained
  FROM users u
)
SELECT cohort_week,
       count(*)::bigint AS cohort_size,
       count(*) FILTER (WHERE retained)::bigint AS retained_d7,
       count(*) FILTER (WHERE retained)::numeric / count(*) AS retention_rate
FROM base
GROUP BY cohort_week;
