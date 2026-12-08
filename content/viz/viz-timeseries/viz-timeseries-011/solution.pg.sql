SELECT signup_at::date AS day, (count(*))::double precision AS signups
FROM users
GROUP BY 1
ORDER BY 1;
