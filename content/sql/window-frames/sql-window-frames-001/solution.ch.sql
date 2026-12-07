-- ClickHouse 24.8: lag() is not available yet; lagInFrame needs the full frame to behave like lag.
WITH daily AS (
  SELECT
    toDate(ordered_at) AS order_date,
    count() AS order_count
  FROM orders
  GROUP BY order_date
)
SELECT
  order_date,
  order_count,
  lagInFrame(order_count, 1, 0) OVER (
    ORDER BY order_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS prev_day_count
FROM daily;
