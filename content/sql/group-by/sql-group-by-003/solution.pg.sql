SELECT
  acquisition_channel,
  count(*)::bigint AS user_count
FROM users
GROUP BY acquisition_channel;
