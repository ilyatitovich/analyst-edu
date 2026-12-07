SELECT
  user_id,
  email,
  arrayElement(splitByChar('.', splitByChar('@', email)[2]), -1) AS tld
FROM users
WHERE user_id <= 100;
