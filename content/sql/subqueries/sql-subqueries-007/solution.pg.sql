SELECT i.item_id, i.name
FROM items AS i
WHERE NOT EXISTS (
  SELECT 1
  FROM order_items AS oi
  WHERE oi.item_id = i.item_id
);
