SELECT o.order_id, o.customer_id, o.amount, c.email
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
ORDER BY o.order_id;
