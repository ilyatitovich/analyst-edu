SELECT device AS device, (count(*))::double precision AS sessions
FROM sessions
GROUP BY 1
ORDER BY 1;
