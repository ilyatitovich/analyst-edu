SELECT
  sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)::bigint AS completed_orders,
  sum(CASE WHEN status <> 'completed' THEN 1 ELSE 0 END)::bigint AS other_orders
FROM orders;
