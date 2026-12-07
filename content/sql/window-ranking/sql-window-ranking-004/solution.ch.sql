SELECT category, item_id, name, price
FROM (
  SELECT
    category,
    item_id,
    name,
    price,
    row_number() OVER (
      PARTITION BY category
      ORDER BY price DESC, item_id
    ) AS rn
  FROM items
) AS ranked
WHERE rn = 1;
