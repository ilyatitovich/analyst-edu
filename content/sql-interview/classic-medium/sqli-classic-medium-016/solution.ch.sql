SELECT toYear(hire_date) AS hire_year,
       count() AS hires
FROM employees
GROUP BY hire_year;
