SELECT
  user_id,
  ROW_NUMBER() OVER (ORDER BY signup_at, user_id) AS signup_number
FROM users;
