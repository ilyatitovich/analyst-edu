WITH order_totals AS (
  SELECT
    o.order_id,
    o.user_id,
    o.status,
    sum(oi.quantity * oi.unit_price) AS total
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.ordered_at >= '2024-01-01'
    AND o.ordered_at < '2024-01-04'
  GROUP BY o.order_id, o.user_id, o.status
)
SELECT
  u.country,
  count(*) FILTER (WHERE t.status = 'completed')::bigint AS completed_orders,
  round(
    sum(t.total) FILTER (WHERE t.status = 'completed')
      / nullif(count(*) FILTER (WHERE t.status = 'completed'), 0),
    2
  ) AS aov
FROM order_totals t
JOIN users u ON u.user_id = t.user_id
GROUP BY u.country
ORDER BY u.country;
