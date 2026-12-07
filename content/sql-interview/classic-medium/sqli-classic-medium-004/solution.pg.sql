WITH monthly AS (
  SELECT date_trunc('month', s.sold_at)::date AS month_start,
         SUM(s.quantity * p.price) AS revenue
  FROM sales s
  JOIN products p ON p.product_id = s.product_id
  GROUP BY 1
)
SELECT month_start, revenue,
       LAG(revenue) OVER (ORDER BY month_start) AS prev_revenue
FROM monthly
ORDER BY month_start;
