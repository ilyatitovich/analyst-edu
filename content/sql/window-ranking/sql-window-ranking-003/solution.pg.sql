WITH category_counts AS (
  SELECT category, COUNT(*)::bigint AS item_count
  FROM items
  GROUP BY category
)
SELECT
  category,
  item_count,
  DENSE_RANK() OVER (ORDER BY item_count DESC) AS category_rank
FROM category_counts;
