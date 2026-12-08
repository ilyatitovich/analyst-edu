SELECT
  splitByChar('_', acquisition_channel)[1] AS channel_family,
  count() AS user_count
FROM users
GROUP BY channel_family;
