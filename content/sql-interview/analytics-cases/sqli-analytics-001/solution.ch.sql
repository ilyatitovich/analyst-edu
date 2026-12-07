SELECT toDate(started_at) AS day,
       uniqExact(user_id) AS dau
FROM sessions
GROUP BY day;
