SELECT country AS country, (count(*))::double precision AS signups
FROM users
GROUP BY 1
ORDER BY 1;
