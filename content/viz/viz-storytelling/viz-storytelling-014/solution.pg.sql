SELECT category AS category, (percentile_cont(.5) within group (order by price))::double precision AS median_price
FROM items
GROUP BY 1
ORDER BY 1;
