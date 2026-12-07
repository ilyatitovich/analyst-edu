SELECT count(DISTINCT user_id)::bigint AS users_with_completed
FROM orders
WHERE status = 'completed'
  AND user_id IN (SELECT user_id FROM sessions);
