SELECT
  split_part(acquisition_channel, '_', 1) AS channel_family,
  count(*)::bigint AS user_count
FROM users
GROUP BY 1;
