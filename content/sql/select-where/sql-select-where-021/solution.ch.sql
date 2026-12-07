SELECT item_id, price, round(price * 0.8, 2) AS sale_price
FROM items
WHERE is_active = 1
  AND category = 'Electronics';
