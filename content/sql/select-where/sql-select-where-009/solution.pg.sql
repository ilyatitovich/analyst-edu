SELECT count(*)::bigint AS n
FROM users
WHERE country IN ('US', 'GB', 'CA');
