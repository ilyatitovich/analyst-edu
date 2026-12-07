SELECT status AS status, (count(distinct user_id))::double precision AS buyers
FROM orders
GROUP BY 1
ORDER BY 1;
