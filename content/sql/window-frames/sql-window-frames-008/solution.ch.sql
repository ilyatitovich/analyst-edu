WITH daily AS (
  SELECT
    toDate(o.ordered_at) AS order_date,
    sum(oi.quantity * oi.unit_price) AS daily_gmv
  FROM orders AS o
  INNER JOIN order_items AS oi ON oi.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY order_date
)
SELECT
  order_date,
  daily_gmv,
  sum(daily_gmv) OVER (
    ORDER BY order_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS cumulative_gmv
FROM daily;
