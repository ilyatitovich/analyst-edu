SELECT u.user_id, u.email
FROM users AS u
WHERE u.country = 'DE'
  AND EXISTS (
    SELECT 1
    FROM sessions AS s
    WHERE s.user_id = u.user_id
      AND s.device = 'tablet'
  );
