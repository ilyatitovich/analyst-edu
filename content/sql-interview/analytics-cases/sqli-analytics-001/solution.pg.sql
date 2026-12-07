SELECT started_at::date AS day,
       count(DISTINCT user_id)::bigint AS dau
FROM sessions
GROUP BY 1;
