SELECT user_id, email
FROM users
WHERE lower(email) LIKE '%@gmail.com';
