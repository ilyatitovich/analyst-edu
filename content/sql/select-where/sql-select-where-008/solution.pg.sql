SELECT count(*)::bigint AS n
FROM installs
WHERE platform = 'android'
  AND (campaign = 'organic' OR campaign IS NULL);
