WITH daily AS (
  SELECT
    toDate(o.ordered_at) AS d,
    sum(oi.quantity * oi.unit_price) AS gmv
  FROM orders AS o
  INNER JOIN order_items AS oi ON oi.order_id = o.order_id
  WHERE o.ordered_at >= '2025-01-01'
    AND o.ordered_at < '2025-02-01'
  GROUP BY d
)
SELECT
  formatDateTime(d, '%Y-%m-%d') AS order_day,
  gmv AS daily_gmv,
  sum(gmv) OVER (
    ORDER BY d
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_gmv
FROM daily
ORDER BY d;
