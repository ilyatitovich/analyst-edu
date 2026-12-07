(SELECT user_id FROM orders
 EXCEPT
 SELECT user_id FROM sessions)
UNION
(SELECT user_id FROM sessions
 EXCEPT
 SELECT user_id FROM orders);
