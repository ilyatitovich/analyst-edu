SELECT dept_id,
       avg(salary) AS avg_salary,
       max(salary) AS max_salary,
       count(*)::bigint AS emp_count
FROM employees
WHERE salary IS NOT NULL
GROUP BY dept_id;
