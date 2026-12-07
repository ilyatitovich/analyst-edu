SELECT customer_id, sale_id, sold_at
FROM (
  SELECT customer_id, sale_id, sold_at,
         row_number() OVER (PARTITION BY customer_id ORDER BY sold_at, sale_id) AS rn
  FROM sales
) t
WHERE rn = 1;
