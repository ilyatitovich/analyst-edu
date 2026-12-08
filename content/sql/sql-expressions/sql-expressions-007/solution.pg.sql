SELECT oi.order_id, ROUND(ABS(oi.quantity * i.price), 2) AS mag
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
ORDER BY oi.order_id, oi.item_id
LIMIT 20;
