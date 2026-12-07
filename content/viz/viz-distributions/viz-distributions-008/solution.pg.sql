SELECT quantity AS quantity, (count(*))::double precision AS lines
FROM order_items
GROUP BY 1
ORDER BY 1;
