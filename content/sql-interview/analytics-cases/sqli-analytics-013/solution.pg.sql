SELECT (SELECT count(DISTINCT user_id) FROM orders)::numeric
       / NULLIF((SELECT count(DISTINCT user_id) FROM sessions), 0) AS session_to_order_rate;
