SELECT
  segment,
  count(*)::bigint AS segment_count
FROM sessions
CROSS JOIN LATERAL unnest(
  string_to_array(trim(BOTH '/' FROM landing_page), '/')
) AS segment
WHERE landing_page LIKE '/category/%'
GROUP BY segment;
