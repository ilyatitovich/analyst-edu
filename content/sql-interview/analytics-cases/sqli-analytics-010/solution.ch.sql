WITH buyers AS (
  SELECT user_id, count() AS completed_orders
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
)
SELECT countIf(completed_orders >= 2) / nullIf(count(), 0) AS repeat_purchase_rate
FROM buyers;
