WITH RECURSIVE chain AS (
  SELECT emp_id, manager_id, 0 AS chain_length
  FROM employees
  UNION ALL
  SELECT c.emp_id, e.manager_id, c.chain_length + 1
  FROM chain c
  JOIN employees e ON e.emp_id = c.manager_id
  WHERE c.manager_id IS NOT NULL
)
SELECT emp_id, max(chain_length) AS chain_length
FROM chain
GROUP BY emp_id;
