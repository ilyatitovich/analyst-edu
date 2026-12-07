SELECT
  user_id,
  row_number() OVER (ORDER BY signup_at, user_id) AS signup_number
FROM users;
