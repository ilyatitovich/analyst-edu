CREATE VIEW v_spend_by_customer AS
SELECT customer_id, SUM(amount) AS total_amount
FROM orders
GROUP BY customer_id;
