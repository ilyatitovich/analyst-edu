SELECT count(*)::bigint AS n
FROM installs
WHERE platform = 'ios'
  AND campaign LIKE 'ua%';
