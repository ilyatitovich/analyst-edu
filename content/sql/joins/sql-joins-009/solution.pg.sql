SELECT
  e.emp_id,
  e.name AS employee_name,
  m.name AS manager_name
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id;
