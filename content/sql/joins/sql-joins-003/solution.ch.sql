SELECT
  u.user_id AS user_id,
  u.email AS email
FROM users u
LEFT ANTI JOIN orders o ON o.user_id = u.user_id;
