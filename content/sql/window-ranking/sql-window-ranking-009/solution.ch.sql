SELECT item_id, name, price
FROM (
  SELECT item_id, name, price,
         dense_rank() OVER (ORDER BY price DESC) AS dr
  FROM items
) t
WHERE dr = 2;
