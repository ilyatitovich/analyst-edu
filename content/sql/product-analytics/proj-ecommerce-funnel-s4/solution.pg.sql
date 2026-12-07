WITH s1 AS (
  SELECT count(DISTINCT user_id) AS n FROM sessions
),
s2 AS (
  SELECT count(DISTINCT user_id) AS n
  FROM orders
  WHERE user_id IN (SELECT user_id FROM sessions)
),
s3 AS (
  SELECT count(DISTINCT user_id) AS n
  FROM orders
  WHERE status = 'completed'
    AND user_id IN (SELECT user_id FROM sessions)
)
SELECT
  s1.n::bigint AS users_with_session,
  s2.n::bigint AS users_with_order,
  s3.n::bigint AS users_with_completed,
  round(100.0 * s2.n / nullif(s1.n, 0), 2) AS session_to_order_pct,
  round(100.0 * s3.n / nullif(s2.n, 0), 2) AS order_to_completed_pct
FROM s1, s2, s3;
