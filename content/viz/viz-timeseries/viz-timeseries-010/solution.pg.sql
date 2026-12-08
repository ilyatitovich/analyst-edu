SELECT ordered_at::date AS day, (count(*))::double precision AS orders
FROM orders
GROUP BY 1
ORDER BY 1;
