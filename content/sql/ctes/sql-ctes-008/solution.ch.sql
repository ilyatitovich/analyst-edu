WITH order_totals AS (
  SELECT
    o.order_id AS order_id,
    o.user_id AS user_id,
    sum(oi.quantity * oi.unit_price) AS order_total
  FROM orders AS o
  INNER JOIN order_items AS oi ON oi.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.order_id, o.user_id
),
user_spend AS (
  SELECT user_id, sum(order_total) AS total_spend
  FROM order_totals
  GROUP BY user_id
),
stats AS (
  SELECT
    avg(total_spend) AS avg_spend,
    toFloat64(sum(total_spend)) AS all_spend
  FROM user_spend
)
SELECT
  u.user_id AS user_id,
  u.total_spend AS total_spend,
  100 * toFloat64(u.total_spend) / s.all_spend AS spend_share_pct
FROM user_spend AS u
CROSS JOIN stats AS s
WHERE toFloat64(u.total_spend) > s.avg_spend;
