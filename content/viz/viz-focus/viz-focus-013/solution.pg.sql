SELECT category AS category, (count(*))::double precision AS items
FROM items
GROUP BY 1
ORDER BY 1;
