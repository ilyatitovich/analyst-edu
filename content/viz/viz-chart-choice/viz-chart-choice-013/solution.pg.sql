SELECT category AS category, (avg(price)::float)::double precision AS mean_price
FROM items
GROUP BY 1
ORDER BY 1;
