SELECT acquisition_channel AS acquisition_channel, (count(*))::double precision AS users
FROM users
GROUP BY 1
ORDER BY 1;
