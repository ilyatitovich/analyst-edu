WITH cohort AS (
  SELECT user_id
  FROM users
  WHERE signup_at >= '2025-01-01'
    AND signup_at < '2025-07-01'
),
revenue AS (
  SELECT o.user_id, SUM(oi.quantity * oi.unit_price) AS completed_revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.user_id
)
SELECT avg(COALESCE(r.completed_revenue, 0)) AS ltv
FROM cohort c
LEFT JOIN revenue r ON r.user_id = c.user_id;
