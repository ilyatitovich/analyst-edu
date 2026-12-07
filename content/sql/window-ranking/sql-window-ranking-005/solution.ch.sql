SELECT
  price_tile,
  count() AS item_count
FROM (
  SELECT ntile(4) OVER (ORDER BY price, item_id) AS price_tile
  FROM items
) AS tiled
GROUP BY price_tile;
