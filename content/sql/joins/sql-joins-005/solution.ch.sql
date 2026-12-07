SELECT
  i.item_id AS item_id,
  i.name AS name
FROM items i
LEFT ANTI JOIN order_items oi ON oi.item_id = i.item_id;
