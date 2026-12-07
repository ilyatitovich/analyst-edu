SELECT item_id, name, price
FROM (
  SELECT item_id, name, price,
         DENSE_RANK() OVER (ORDER BY price DESC) AS dr
  FROM items
) t
WHERE dr = 2;
