SELECT
  CASE WHEN u.acquisition_channel LIKE 'paid%' THEN 'paid' ELSE 'organic_like' END AS channel_group,
  count(DISTINCT u.user_id)::bigint AS buyers,
  count(*)::bigint AS completed_orders
FROM users u
JOIN orders o ON o.user_id = u.user_id
WHERE o.status = 'completed'
GROUP BY channel_group;
