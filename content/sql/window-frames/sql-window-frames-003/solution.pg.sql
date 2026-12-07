WITH daily AS (
  SELECT
    DATE(ordered_at) AS order_date,
    COUNT(*)::bigint AS daily_orders
  FROM orders
  WHERE status = 'completed'
  GROUP BY DATE(ordered_at)
)
SELECT
  order_date,
  daily_orders,
  SUM(daily_orders) OVER (
    ORDER BY order_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  )::bigint AS running_orders
FROM daily;
