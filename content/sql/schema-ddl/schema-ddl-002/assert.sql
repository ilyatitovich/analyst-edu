SELECT
  (SELECT COUNT(*) FROM information_schema.table_constraints
   WHERE table_schema = current_schema() AND table_name = 'orders' AND constraint_type = 'FOREIGN KEY')::int AS fk_count,
  (SELECT COUNT(*) FROM information_schema.check_constraints
   WHERE constraint_schema = current_schema())::int AS check_count;
