SELECT (
  SELECT coalesce(sum(oi.quantity * oi.unit_price), 0)
  FROM order_items oi
  INNER JOIN orders o ON o.order_id = oi.order_id
  WHERE o.status = 'completed'
) / nullIf((SELECT uniqExact(user_id) FROM sessions), 0) AS arpu;
