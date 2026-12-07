SELECT (SELECT uniqExact(user_id) FROM orders)
       / nullIf((SELECT uniqExact(user_id) FROM sessions), 0) AS session_to_order_rate;
