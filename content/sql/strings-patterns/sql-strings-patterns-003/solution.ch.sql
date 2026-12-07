SELECT user_id, splitByChar('@', email)[2] AS email_domain
FROM users
WHERE user_id <= 100;
