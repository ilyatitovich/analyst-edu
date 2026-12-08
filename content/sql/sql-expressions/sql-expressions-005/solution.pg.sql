SELECT item_id, price,
  (price / NULLIF(MAX(price) OVER (), 0))::float AS pct_of_max
FROM items
ORDER BY item_id;
