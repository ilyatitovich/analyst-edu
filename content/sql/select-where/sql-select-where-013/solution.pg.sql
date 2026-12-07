SELECT count(*)::bigint AS n
FROM accounts
WHERE industry NOT IN ('media', 'other');
