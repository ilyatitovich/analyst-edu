SELECT
  i.category AS category,
  sum(oi.quantity * oi.unit_price) AS total_revenue,
  sum(CASE WHEN o.status = 'completed' THEN oi.quantity * oi.unit_price ELSE 0 END) AS completed_revenue
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN items i ON i.item_id = oi.item_id
GROUP BY i.category;
