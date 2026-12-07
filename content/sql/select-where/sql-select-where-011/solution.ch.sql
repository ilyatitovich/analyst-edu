SELECT count() AS n
FROM sessions
WHERE device = 'desktop'
   OR device = 'tablet';
