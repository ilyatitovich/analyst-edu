SELECT emp_id, dept_id, salary,
       rank() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE salary IS NOT NULL;
