SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY salary)::numeric AS median_salary
FROM employees
WHERE salary IS NOT NULL;
