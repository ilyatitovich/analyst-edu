SELECT
  coalesce(landing_page, 'unknown') AS page,
  count(*)::bigint AS sessions
FROM sessions
GROUP BY 1
ORDER BY 1;
