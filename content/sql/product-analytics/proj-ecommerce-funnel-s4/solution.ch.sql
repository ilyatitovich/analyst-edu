WITH s1 AS (
  SELECT uniqExact(user_id) AS n FROM sessions
),
s2 AS (
  SELECT uniqExact(user_id) AS n
  FROM orders
  WHERE user_id IN (SELECT user_id FROM sessions)
),
s3 AS (
  SELECT uniqExact(user_id) AS n
  FROM orders
  WHERE status = 'completed'
    AND user_id IN (SELECT user_id FROM sessions)
)
SELECT
  (SELECT n FROM s1) AS users_with_session,
  (SELECT n FROM s2) AS users_with_order,
  (SELECT n FROM s3) AS users_with_completed,
  round(100.0 * (SELECT n FROM s2) / nullIf((SELECT n FROM s1), 0), 2) AS session_to_order_pct,
  round(100.0 * (SELECT n FROM s3) / nullIf((SELECT n FROM s2), 0), 2) AS order_to_completed_pct;
