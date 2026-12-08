SELECT category AS category, (count(*))::double precision AS products
FROM items
GROUP BY 1
ORDER BY 1;
