WITH lines AS (
  SELECT
    i.category,
    oi.quantity * oi.unit_price AS line_revenue
  FROM order_items AS oi
  JOIN orders AS o ON o.order_id = oi.order_id
  JOIN items AS i ON i.item_id = oi.item_id
  WHERE o.status = 'completed'
)
SELECT category, SUM(line_revenue) AS revenue
FROM lines
GROUP BY category;
