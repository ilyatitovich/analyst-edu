SELECT
  user_id,
  email,
  reverse(split_part(reverse(split_part(email, '@', 2)), '.', 1)) AS tld
FROM users
WHERE user_id <= 100;
