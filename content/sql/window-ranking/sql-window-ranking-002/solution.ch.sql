SELECT
  user_id,
  row_number() OVER (ORDER BY signup_at, user_id) AS signup_number
FROM users
WHERE signup_at >= '2025-01-01'
  AND signup_at < '2025-04-01';
