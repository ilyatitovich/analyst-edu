WITH RECURSIVE tree AS (
  SELECT emp_id, 0 AS depth FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.emp_id, t.depth + 1
  FROM employees e
  JOIN tree t ON e.manager_id = t.emp_id
)
SELECT emp_id, depth FROM tree;
