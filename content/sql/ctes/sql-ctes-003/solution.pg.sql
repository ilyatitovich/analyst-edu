WITH completed AS (
  SELECT DATE(ordered_at) AS order_date
  FROM orders
  WHERE status = 'completed'
),
daily AS (
  SELECT order_date, COUNT(*) AS n_orders
  FROM completed
  GROUP BY order_date
)
SELECT AVG(n_orders) AS avg_daily_orders
FROM daily;
