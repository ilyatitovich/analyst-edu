WITH session_user_ids AS (
  SELECT DISTINCT user_id FROM sessions
),
buyer_ids AS (
  SELECT DISTINCT user_id FROM orders WHERE status = 'completed'
)
SELECT
  (SELECT COUNT(*) FROM session_user_ids)::bigint AS session_users,
  (SELECT COUNT(*) FROM buyer_ids)::bigint AS buyers,
  COUNT(*)::bigint AS session_and_buyers
FROM session_user_ids AS s
JOIN buyer_ids AS b ON b.user_id = s.user_id;
