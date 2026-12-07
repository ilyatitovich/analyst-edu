SELECT emp_id, dept_id, salary,
       salary / SUM(salary) OVER (PARTITION BY dept_id) AS pct_of_dept
FROM employees
WHERE salary IS NOT NULL;
