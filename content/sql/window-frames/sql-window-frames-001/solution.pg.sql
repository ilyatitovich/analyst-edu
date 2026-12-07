WITH daily AS (
  SELECT
    DATE(ordered_at) AS order_date,
    COUNT(*)::bigint AS order_count
  FROM orders
  GROUP BY DATE(ordered_at)
)
SELECT
  order_date,
  order_count,
  LAG(order_count, 1, 0) OVER (ORDER BY order_date) AS prev_day_count
FROM daily;
