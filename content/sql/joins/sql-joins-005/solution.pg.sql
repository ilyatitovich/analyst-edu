SELECT
  i.item_id,
  i.name
FROM items i
LEFT JOIN order_items oi ON oi.item_id = i.item_id
WHERE oi.order_id IS NULL;
