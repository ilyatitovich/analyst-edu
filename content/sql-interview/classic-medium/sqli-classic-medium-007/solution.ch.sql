SELECT median(salary) AS median_salary
FROM employees
WHERE salary IS NOT NULL;
