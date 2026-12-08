SELECT constraint_type
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'products' AND constraint_type = 'UNIQUE';
