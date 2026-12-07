WITH cat AS (
  SELECT p.category, SUM(s.quantity * p.price) AS revenue
  FROM sales s
  JOIN products p ON p.product_id = s.product_id
  GROUP BY p.category
)
SELECT category, revenue,
       revenue / SUM(revenue) OVER () AS pct_of_total
FROM cat;
