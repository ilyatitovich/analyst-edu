SELECT SUM(oi.quantity * oi.unit_price)
       / NULLIF(count(DISTINCT o.order_id), 0) AS aov
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'completed';
