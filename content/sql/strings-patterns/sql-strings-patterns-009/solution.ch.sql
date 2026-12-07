SELECT
  JSONExtractString(properties, 'source') AS source,
  count() AS event_count
FROM events
GROUP BY source;
