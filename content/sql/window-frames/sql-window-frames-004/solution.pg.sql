WITH daily AS (
  SELECT
    DATE(ordered_at) AS order_date,
    COUNT(*)::bigint AS daily_orders
  FROM orders
  GROUP BY DATE(ordered_at)
)
SELECT
  order_date,
  daily_orders,
  AVG(daily_orders) OVER (
    ORDER BY order_date
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS moving_avg_7d
FROM daily;
