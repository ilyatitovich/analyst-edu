WITH cat AS (
  SELECT p.category, sum(s.quantity * p.price) AS revenue
  FROM sales s
  INNER JOIN products p ON p.product_id = s.product_id
  GROUP BY p.category
)
SELECT category, revenue,
       revenue / sum(revenue) OVER () AS pct_of_total
FROM cat;
