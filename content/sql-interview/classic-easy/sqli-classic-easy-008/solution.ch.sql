SELECT p.product_id, p.name
FROM products p
LEFT JOIN sales s ON s.product_id = p.product_id
WHERE s.sale_id IS NULL;
