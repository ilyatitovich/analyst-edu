SELECT item_id, name, price
FROM items
WHERE is_active = 1
  AND price BETWEEN 20 AND 40;
