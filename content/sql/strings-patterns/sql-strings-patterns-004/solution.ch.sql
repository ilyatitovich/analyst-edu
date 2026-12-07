SELECT item_id, name
FROM items
WHERE positionCaseInsensitive(name, 'phone') > 0;
