SELECT i.item_id, i.name, i.category, i.price
FROM items AS i
WHERE i.price > (
  SELECT AVG(i2.price)
  FROM items AS i2
  WHERE i2.category = i.category
);
