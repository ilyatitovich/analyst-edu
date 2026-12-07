SELECT
  category,
  count(*)::bigint AS item_count
FROM items
WHERE is_active
GROUP BY category;
