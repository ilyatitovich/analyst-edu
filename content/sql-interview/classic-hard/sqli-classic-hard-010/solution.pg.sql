SELECT DISTINCT p.user_id
FROM events p
JOIN events l
  ON l.user_id = p.user_id
 AND l.event_at > p.event_at
WHERE p.event_name = 'purchase'
  AND l.event_name = 'logout';
