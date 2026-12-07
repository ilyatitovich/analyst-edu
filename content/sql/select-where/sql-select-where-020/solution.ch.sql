SELECT item_id, name || ' (' || category || ')' AS label
FROM items
WHERE is_active = 1;
