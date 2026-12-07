SELECT
  o.order_id,
  o.user_id,
  u.country,
  o.status
FROM orders o
JOIN users u ON u.user_id = o.user_id
WHERE o.ordered_at >= '2025-03-15'
  AND o.ordered_at < '2025-03-16';
