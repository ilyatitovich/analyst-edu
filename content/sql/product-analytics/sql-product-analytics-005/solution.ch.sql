SELECT
  toFloat64((
    SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)
    FROM order_items oi
    JOIN orders o ON o.order_id = oi.order_id
    WHERE o.status = 'completed'
  ))
  / NULLIF((SELECT uniqExact(user_id) FROM sessions), 0) AS arpu;
