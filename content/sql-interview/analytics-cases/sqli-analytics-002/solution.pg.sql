SELECT date_trunc('month', started_at)::date AS month_start,
       count(DISTINCT user_id)::bigint AS mau
FROM sessions
GROUP BY 1;
