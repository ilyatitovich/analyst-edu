SELECT uniqExact(user_id) AS users_with_order
FROM orders
WHERE user_id IN (SELECT user_id FROM sessions);
