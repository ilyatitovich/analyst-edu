SELECT count() AS n
FROM accounts
WHERE industry NOT IN ('media', 'other');
