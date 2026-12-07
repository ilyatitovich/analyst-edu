SELECT item_id FROM items
EXCEPT
SELECT item_id FROM order_items;
