SELECT
  category,
  round(avg(price), 2) AS avg_price
FROM items
GROUP BY category;
