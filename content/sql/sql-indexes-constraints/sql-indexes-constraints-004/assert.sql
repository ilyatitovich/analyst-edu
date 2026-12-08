SELECT indexname
FROM pg_indexes
WHERE schemaname = current_schema() AND indexname = 'tickets_open_idx';
