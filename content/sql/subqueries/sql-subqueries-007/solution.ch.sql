-- order_items.item_id is never NULL, so NOT IN is safe here.
SELECT item_id, name
FROM items
WHERE item_id NOT IN (SELECT item_id FROM order_items);
