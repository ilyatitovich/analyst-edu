SELECT category, item_id, price, price_rank
FROM (
  SELECT category, item_id, price,
         rank() OVER (PARTITION BY category ORDER BY price DESC) AS price_rank
  FROM items
) t
WHERE price_rank = 3;
