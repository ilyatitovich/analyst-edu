WITH daily AS (
  SELECT
    date_trunc('day', o.ordered_at)::date AS d,
    sum(oi.quantity * oi.unit_price) AS gmv
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.ordered_at >= '2025-01-01'
    AND o.ordered_at < '2025-02-01'
  GROUP BY 1
)
SELECT
  to_char(d, 'YYYY-MM-DD') AS order_day,
  gmv AS daily_gmv,
  sum(gmv) OVER (
    ORDER BY d
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_gmv
FROM daily
ORDER BY d;
