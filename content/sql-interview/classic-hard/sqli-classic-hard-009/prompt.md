Return pairs of overlapping salary_history rows for the same emp_id.
Columns: `emp_id`, `valid_from_a`, `valid_from_b` with valid_from_a < valid_from_b.
Overlap if ranges intersect (treat NULL valid_to as open-ended).
