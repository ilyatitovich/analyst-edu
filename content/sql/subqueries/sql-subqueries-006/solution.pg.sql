SELECT u.user_id, u.email
FROM users AS u
WHERE EXISTS (
  SELECT 1
  FROM sessions AS s
  WHERE s.user_id = u.user_id
    AND s.device = 'tablet'
);
