SELECT
  sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,
  sum(CASE WHEN status <> 'completed' THEN 1 ELSE 0 END) AS other_orders
FROM orders;
