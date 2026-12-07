SELECT
  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)::bigint AS completed_orders,
  SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END)::bigint AS cancelled_orders,
  SUM(CASE WHEN status NOT IN ('completed', 'cancelled') THEN 1 ELSE 0 END)::bigint AS other_orders
FROM orders;
