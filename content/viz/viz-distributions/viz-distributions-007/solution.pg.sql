SELECT floor(price/20)*20 AS band_start, (count(*))::double precision AS products
FROM items
GROUP BY 1
ORDER BY 1;
