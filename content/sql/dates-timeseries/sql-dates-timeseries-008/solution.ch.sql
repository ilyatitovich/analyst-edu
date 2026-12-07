SELECT
  toHour(ordered_at) AS hour_of_day,
  count() AS orders
FROM orders
GROUP BY hour_of_day
ORDER BY hour_of_day;
