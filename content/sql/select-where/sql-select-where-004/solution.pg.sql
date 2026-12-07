SELECT count(*)::bigint AS n
FROM orders
WHERE status = 'completed';
