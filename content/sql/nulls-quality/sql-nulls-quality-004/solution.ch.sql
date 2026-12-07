SELECT
  platform,
  count() AS installs_no_campaign
FROM installs
WHERE campaign IS NULL
GROUP BY platform
ORDER BY platform;
