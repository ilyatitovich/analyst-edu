WITH norm AS (
  SELECT
    multiIf(
      landing_page IS NULL, 'unknown',
      lower(landing_page) != '/' AND endsWith(lower(landing_page), '/'),
        substring(lower(landing_page), 1, length(lower(landing_page)) - 1),
      lower(landing_page)
    ) AS landing_page
  FROM sessions
)
SELECT landing_page, count() AS session_count
FROM norm
GROUP BY landing_page;
