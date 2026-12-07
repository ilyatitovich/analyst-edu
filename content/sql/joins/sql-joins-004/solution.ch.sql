SELECT
  o.order_id AS order_id,
  o.user_id AS user_id,
  u.country AS country,
  o.status AS status
FROM orders o
JOIN users u ON u.user_id = o.user_id
WHERE o.ordered_at >= '2025-03-15'
  AND o.ordered_at < '2025-03-16';
