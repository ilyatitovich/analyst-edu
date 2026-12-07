SELECT gs AS missing_id
FROM generate_series(
  (SELECT min(emp_id) FROM employees),
  (SELECT max(emp_id) FROM employees)
) AS gs
EXCEPT
SELECT emp_id FROM employees;
