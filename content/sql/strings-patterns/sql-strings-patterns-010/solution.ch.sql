SELECT
  segment,
  count() AS segment_count
FROM (
  SELECT arrayJoin(
    splitByChar('/', trim(BOTH '/' FROM assumeNotNull(landing_page)))
  ) AS segment
  FROM sessions
  WHERE landing_page IS NOT NULL
    AND startsWith(landing_page, '/category/')
) AS exploded
GROUP BY segment;
