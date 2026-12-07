WITH session_user_ids AS (
  SELECT DISTINCT user_id FROM sessions
),
buyer_ids AS (
  SELECT DISTINCT user_id FROM orders WHERE status = 'completed'
)
SELECT
  (SELECT count() FROM session_user_ids) AS session_users,
  (SELECT count() FROM buyer_ids) AS buyers,
  count() AS session_and_buyers
FROM session_user_ids AS s
INNER JOIN buyer_ids AS b ON b.user_id = s.user_id;
