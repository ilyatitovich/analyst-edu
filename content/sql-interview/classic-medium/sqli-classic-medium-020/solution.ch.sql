SELECT e.emp_id, e.name
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
WHERE e.hire_date < m.hire_date;
