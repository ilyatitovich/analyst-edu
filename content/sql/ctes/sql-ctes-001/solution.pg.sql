WITH completed AS (
  SELECT order_id
  FROM orders
  WHERE status = 'completed'
)
SELECT COUNT(*)::bigint AS completed_orders
FROM completed;
