SELECT
  CASE WHEN device = 'mobile' THEN 'phone' ELSE 'other' END AS device_group,
  count() AS session_count
FROM sessions
GROUP BY device_group;
