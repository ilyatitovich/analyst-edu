SELECT
  category,
  AVG(price) AS avg_price
FROM items
GROUP BY category
HAVING AVG(price) > (SELECT AVG(price) FROM items);
