SELECT
  item_id,
  name,
  price,
  RANK() OVER (ORDER BY price DESC) AS price_rank
FROM items;
