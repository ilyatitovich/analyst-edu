SELECT
  category,
  avg(price) AS avg_price
FROM items
GROUP BY category
HAVING avg(price) > (SELECT avg(price) FROM items);
