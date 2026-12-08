SELECT user_id::text AS user_key, email
FROM users
ORDER BY user_id
LIMIT 10;
