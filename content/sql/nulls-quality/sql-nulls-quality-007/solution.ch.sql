WITH order_totals AS (
  SELECT
    o.order_id AS order_id,
    o.user_id AS user_id,
    o.status AS status,
    sum(oi.quantity * oi.unit_price) AS total
  FROM orders AS o
  INNER JOIN order_items AS oi ON oi.order_id = o.order_id
  WHERE o.ordered_at >= '2024-01-01'
    AND o.ordered_at < '2024-01-04'
  GROUP BY o.order_id, o.user_id, o.status
)
SELECT
  u.country AS country,
  countIf(t.status = 'completed') AS completed_orders,
  round(
    toFloat64(sumIf(t.total, t.status = 'completed'))
      / nullIf(countIf(t.status = 'completed'), 0),
    2
  ) AS aov
FROM order_totals AS t
INNER JOIN users AS u ON u.user_id = t.user_id
GROUP BY u.country
ORDER BY u.country;
