SELECT
  oi.order_id AS order_id,
  i.name AS name,
  oi.quantity AS quantity
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
WHERE oi.order_id BETWEEN 1 AND 20;
