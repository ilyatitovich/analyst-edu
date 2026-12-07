SELECT item_id, name, price
FROM items
WHERE price > (SELECT AVG(price) FROM items);
