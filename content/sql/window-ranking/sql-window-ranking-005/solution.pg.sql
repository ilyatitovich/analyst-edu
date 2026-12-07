SELECT
  price_tile,
  COUNT(*)::bigint AS item_count
FROM (
  SELECT NTILE(4) OVER (ORDER BY price, item_id) AS price_tile
  FROM items
) AS tiled
GROUP BY price_tile;
