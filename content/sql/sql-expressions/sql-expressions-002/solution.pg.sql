SELECT oi.order_id, oi.quantity, ROUND(oi.quantity * i.price, 2) AS line_total
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
ORDER BY oi.order_id, oi.item_id
LIMIT 50;
