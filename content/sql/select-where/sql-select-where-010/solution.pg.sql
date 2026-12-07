SELECT item_id, name, price
FROM items
WHERE is_active
  AND price BETWEEN 20 AND 40;
