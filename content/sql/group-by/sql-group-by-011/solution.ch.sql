SELECT
  if(empty(category), '(all)', category) AS category,
  line_count
FROM (
  SELECT
    category,
    count() AS line_count
  FROM (
    SELECT i.category AS category
    FROM order_items oi
    JOIN items i ON i.item_id = oi.item_id
  )
  GROUP BY ROLLUP(category)
);
