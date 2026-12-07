WITH daily AS (
  SELECT
    toDate(ordered_at) AS order_date,
    count() AS daily_orders
  FROM orders
  WHERE status = 'completed'
  GROUP BY order_date
)
SELECT
  order_date,
  daily_orders,
  sum(daily_orders) OVER (
    ORDER BY order_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_orders
FROM daily;
