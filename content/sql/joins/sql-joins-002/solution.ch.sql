SELECT
  o.user_id AS user_id,
  sum(oi.quantity * oi.unit_price) AS gmv
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'completed'
GROUP BY o.user_id
ORDER BY gmv DESC, user_id ASC
LIMIT 5;
