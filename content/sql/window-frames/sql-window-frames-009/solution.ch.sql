SELECT DISTINCT
  category,
  first_value(name) OVER (
    PARTITION BY category
    ORDER BY price DESC, item_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS most_expensive_name,
  last_value(name) OVER (
    PARTITION BY category
    ORDER BY price DESC, item_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS least_expensive_name
FROM items
WHERE is_active = 1;
