SELECT
  i.item_id AS item_id,
  i.name AS name,
  i.category AS category,
  i.price AS price
FROM items AS i
INNER JOIN (
  SELECT category, avg(price) AS category_avg
  FROM items
  GROUP BY category
) AS c ON i.category = c.category
WHERE toFloat64(i.price) > c.category_avg;
