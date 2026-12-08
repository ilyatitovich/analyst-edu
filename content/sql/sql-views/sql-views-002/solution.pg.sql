CREATE VIEW v_order_customer AS
SELECT o.order_id, c.email, o.amount
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;
