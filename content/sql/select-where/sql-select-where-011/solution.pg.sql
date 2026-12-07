SELECT count(*)::bigint AS n
FROM sessions
WHERE device = 'desktop'
   OR device = 'tablet';
