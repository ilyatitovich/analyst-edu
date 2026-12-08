SELECT COUNT(*)::int AS n
FROM information_schema.views
WHERE table_schema = current_schema() AND table_name = 'v_old';
