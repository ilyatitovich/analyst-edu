SELECT
  properties->>'source' AS source,
  count(*)::bigint AS event_count
FROM events
GROUP BY 1;
