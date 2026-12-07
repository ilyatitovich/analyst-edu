SELECT
  item_id,
  name,
  price,
  rank() OVER (ORDER BY price DESC) AS price_rank
FROM items;
