SELECT user_id, split_part(email, '@', 2) AS email_domain
FROM users
WHERE user_id <= 100;
