SELECT
  sumIf(oi.quantity * oi.unit_price, i.category = 'electronics') AS electronics_revenue,
  sumIf(oi.quantity * oi.unit_price, i.category != 'electronics') AS other_revenue
FROM order_items oi
INNER JOIN orders o ON o.order_id = oi.order_id
INNER JOIN items i ON i.item_id = oi.item_id
WHERE o.status = 'completed';
