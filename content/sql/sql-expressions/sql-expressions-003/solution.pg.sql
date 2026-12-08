SELECT order_id, COALESCE(status, 'unknown') AS status_label
FROM orders
ORDER BY order_id
LIMIT 50;
