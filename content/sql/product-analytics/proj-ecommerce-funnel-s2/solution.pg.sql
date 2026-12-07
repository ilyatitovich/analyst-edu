SELECT count(DISTINCT user_id)::bigint AS users_with_order
FROM orders
WHERE user_id IN (SELECT user_id FROM sessions);
