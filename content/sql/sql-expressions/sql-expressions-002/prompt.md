From `order_items` oi join `items` i on item_id, return oi.order_id, oi.quantity, and `line_total` = quantity * price rounded to 2 decimals for the first 50 rows by order_id, item_id.
