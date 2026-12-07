SELECT EXTRACT(YEAR FROM hire_date)::int AS hire_year,
       count(*)::bigint AS hires
FROM employees
GROUP BY 1;
