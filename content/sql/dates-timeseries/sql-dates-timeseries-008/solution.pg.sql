SELECT
  extract(hour FROM ordered_at)::int AS hour_of_day,
  count(*)::bigint AS orders
FROM orders
GROUP BY 1
ORDER BY 1;
