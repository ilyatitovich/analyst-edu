SELECT DISTINCT
  category,
  FIRST_VALUE(name) OVER (
    PARTITION BY category
    ORDER BY price DESC, item_id
  ) AS most_expensive_name,
  LAST_VALUE(name) OVER (
    PARTITION BY category
    ORDER BY price DESC, item_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS least_expensive_name
FROM items
WHERE is_active;
