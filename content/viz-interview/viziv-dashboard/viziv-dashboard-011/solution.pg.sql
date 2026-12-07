SELECT status AS status, (count(*))::double precision AS orders
FROM orders
GROUP BY 1
ORDER BY orders DESC, status;
