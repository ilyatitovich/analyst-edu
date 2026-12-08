SELECT indexname
FROM pg_indexes
WHERE schemaname = current_schema() AND tablename = 'customers' AND indexname = 'customers_email_idx';
