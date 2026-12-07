SELECT count() AS n
FROM sessions
WHERE device = 'mobile'
  AND ended_at IS NOT NULL;
