SELECT user_id FROM sessions
EXCEPT
SELECT user_id FROM orders;
