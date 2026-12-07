SELECT p.product_id, SUM(s.quantity * p.price) AS revenue
FROM sales s
JOIN products p ON p.product_id = s.product_id
GROUP BY p.product_id
ORDER BY revenue DESC
LIMIT 3;
