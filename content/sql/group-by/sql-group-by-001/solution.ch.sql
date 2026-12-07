SELECT
  category,
  count() AS item_count
FROM items
WHERE is_active = 1
GROUP BY category;
