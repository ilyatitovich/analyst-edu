SELECT indexname
FROM pg_indexes
WHERE schemaname = current_schema() AND indexname = 'orders_cust_created_idx';
