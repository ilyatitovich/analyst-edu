SELECT
  CASE WHEN u.acquisition_channel LIKE 'paid%' THEN 'paid' ELSE 'organic_like' END AS channel_group,
  uniqExact(u.user_id) AS buyers,
  count() AS completed_orders
FROM users u
JOIN orders o ON o.user_id = u.user_id
WHERE o.status = 'completed'
GROUP BY channel_group;
