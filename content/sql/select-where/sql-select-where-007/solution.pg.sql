SELECT count(*)::bigint AS n
FROM accounts
WHERE industry = 'fintech'
  AND country <> 'US';
