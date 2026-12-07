SELECT e.emp_id, e.name, e.salary
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary IS NOT NULL
  AND m.salary IS NOT NULL
  AND e.salary > m.salary;
