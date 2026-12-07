SELECT
  sumIf(1, status = 'completed') AS completed_orders,
  sumIf(1, status = 'cancelled') AS cancelled_orders,
  sumIf(1, status NOT IN ('completed', 'cancelled')) AS other_orders
FROM orders;
