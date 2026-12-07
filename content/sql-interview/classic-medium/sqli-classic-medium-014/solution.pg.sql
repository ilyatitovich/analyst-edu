SELECT s.customer_id
FROM sales s
JOIN products p ON p.product_id = s.product_id
GROUP BY s.customer_id
HAVING count(DISTINCT p.category) >= 2;
