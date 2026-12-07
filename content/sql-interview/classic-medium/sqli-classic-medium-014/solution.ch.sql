SELECT s.customer_id
FROM sales s
INNER JOIN products p ON p.product_id = s.product_id
GROUP BY s.customer_id
HAVING uniqExact(p.category) >= 2;
