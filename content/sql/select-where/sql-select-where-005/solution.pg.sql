SELECT item_id, name, price
FROM items
WHERE is_active
  AND price > 50;
