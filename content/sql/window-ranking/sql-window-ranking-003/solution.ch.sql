WITH category_counts AS (
  SELECT category, count() AS item_count
  FROM items
  GROUP BY category
)
SELECT
  category,
  item_count,
  dense_rank() OVER (ORDER BY item_count DESC) AS category_rank
FROM category_counts;
