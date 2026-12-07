WITH daily AS (
  SELECT
    DATE(o.ordered_at) AS order_date,
    SUM(oi.quantity * oi.unit_price) AS daily_gmv
  FROM orders AS o
  JOIN order_items AS oi ON oi.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY DATE(o.ordered_at)
)
SELECT
  order_date,
  daily_gmv,
  SUM(daily_gmv) OVER (
    ORDER BY order_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS cumulative_gmv
FROM daily;
