SELECT uniqExact(user_id) AS users_with_completed
FROM orders
WHERE status = 'completed'
  AND user_id IN (SELECT user_id FROM sessions);
