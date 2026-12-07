SELECT
  CASE
    WHEN price < 20 THEN 'low'
    WHEN price < 60 THEN 'mid'
    ELSE 'high'
  END AS price_bucket,
  count(*)::bigint AS item_count
FROM items
GROUP BY price_bucket;
