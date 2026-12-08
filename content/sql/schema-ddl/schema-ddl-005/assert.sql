SELECT constraint_name
FROM information_schema.table_constraints
WHERE table_schema = current_schema() AND table_name = 'profiles' AND constraint_type = 'UNIQUE';
