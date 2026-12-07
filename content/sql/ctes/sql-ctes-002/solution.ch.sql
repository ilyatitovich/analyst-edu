WITH lines AS (
  SELECT
    i.category AS category,
    oi.quantity * oi.unit_price AS line_revenue
  FROM order_items AS oi
  INNER JOIN orders AS o ON o.order_id = oi.order_id
  INNER JOIN items AS i ON i.item_id = oi.item_id
  WHERE o.status = 'completed'
)
SELECT category, sum(line_revenue) AS revenue
FROM lines
GROUP BY category;
