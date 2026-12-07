SELECT
  coalesce(landing_page, 'unknown') AS page,
  count() AS sessions
FROM sessions
GROUP BY page
ORDER BY page;
