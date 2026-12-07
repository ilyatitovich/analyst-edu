SELECT s1.product_id AS product_a,
       s2.product_id AS product_b,
       count(*)::bigint AS pair_count
FROM sales s1
JOIN sales s2
  ON s1.customer_id = s2.customer_id
 AND s1.sold_at = s2.sold_at
 AND s1.product_id < s2.product_id
GROUP BY 1, 2
HAVING count(*) >= 2;
