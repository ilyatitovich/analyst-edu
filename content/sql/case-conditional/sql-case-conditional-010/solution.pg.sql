SELECT
  SUM(CASE WHEN i.category = 'electronics' THEN oi.quantity * oi.unit_price ELSE 0 END) AS electronics_revenue,
  SUM(CASE WHEN i.category <> 'electronics' THEN oi.quantity * oi.unit_price ELSE 0 END) AS other_revenue
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN items i ON i.item_id = oi.item_id
WHERE o.status = 'completed';
