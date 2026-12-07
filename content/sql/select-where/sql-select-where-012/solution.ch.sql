SELECT count() AS n
FROM sessions
WHERE landing_page LIKE '/category/%';
