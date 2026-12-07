SELECT
  category,
  count() AS item_count,
  round(avg(price), 2) AS avg_price
FROM items
WHERE is_active = 1
GROUP BY category
HAVING count() >= 10
   AND avg(price) > 30;
