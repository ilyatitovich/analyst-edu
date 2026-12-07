SELECT user_id, session_id
FROM (
  SELECT
    s.user_id,
    s.session_id,
    row_number() OVER (
      PARTITION BY s.user_id
      ORDER BY s.started_at DESC, s.session_id DESC
    ) AS rn
  FROM sessions s
  JOIN users u ON u.user_id = s.user_id
  WHERE u.country = 'AU'
) latest
WHERE rn = 1;
