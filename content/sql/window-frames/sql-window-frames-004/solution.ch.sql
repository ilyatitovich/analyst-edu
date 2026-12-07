WITH daily AS (
  SELECT
    toDate(ordered_at) AS order_date,
    count() AS daily_orders
  FROM orders
  GROUP BY order_date
)
SELECT
  order_date,
  daily_orders,
  avg(daily_orders) OVER (
    ORDER BY order_date
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS moving_avg_7d
FROM daily;
