SELECT user_id, email
FROM users
WHERE email ~ '^[a-z0-9._%+-]+@analyst\.edu$';
