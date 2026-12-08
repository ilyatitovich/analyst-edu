SELECT column_name, is_identity
FROM information_schema.columns
WHERE table_schema = current_schema() AND table_name = 'notes'
ORDER BY ordinal_position;
