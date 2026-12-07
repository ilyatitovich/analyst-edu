SELECT dept_id, emp_id, salary
FROM (
  SELECT dept_id, emp_id, salary,
         dense_rank() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
  FROM employees
  WHERE salary IS NOT NULL
) t
WHERE dr = 2;
