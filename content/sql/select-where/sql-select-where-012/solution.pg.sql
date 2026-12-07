SELECT count(*)::bigint AS n
FROM sessions
WHERE landing_page LIKE '/category/%';
