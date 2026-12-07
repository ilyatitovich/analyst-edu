SELECT
  acquisition_channel,
  count() AS user_count
FROM users
GROUP BY acquisition_channel;
