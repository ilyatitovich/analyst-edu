SELECT DISTINCT p.user_id
FROM events p
INNER JOIN events l ON l.user_id = p.user_id
WHERE p.event_name = 'purchase'
  AND l.event_name = 'logout'
  AND l.event_at > p.event_at;
