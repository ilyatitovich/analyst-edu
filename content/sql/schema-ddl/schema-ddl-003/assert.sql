SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_schema = current_schema() AND table_name = 'products' AND column_name = 'active';
