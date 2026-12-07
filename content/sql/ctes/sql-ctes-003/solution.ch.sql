WITH completed AS (
  SELECT toDate(ordered_at) AS order_date
  FROM orders
  WHERE status = 'completed'
),
daily AS (
  SELECT order_date, count() AS n_orders
  FROM completed
  GROUP BY order_date
)
SELECT avg(n_orders) AS avg_daily_orders
FROM daily;
