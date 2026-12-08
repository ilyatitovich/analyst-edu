SELECT COUNT(*)::int AS n
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'tickets' AND constraint_type = 'CHECK';
