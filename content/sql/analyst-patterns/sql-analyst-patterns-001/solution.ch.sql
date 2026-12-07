SELECT category, item_id, price
FROM (
  SELECT
    category,
    item_id,
    price,
    row_number() OVER (
      PARTITION BY category
      ORDER BY price DESC, item_id
    ) AS rn
  FROM items
  WHERE is_active = 1
) AS ranked
WHERE rn <= 3
ORDER BY category, rn;
