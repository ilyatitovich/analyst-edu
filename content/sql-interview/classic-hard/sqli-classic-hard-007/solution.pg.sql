WITH ordered AS (
  SELECT salary,
         ROW_NUMBER() OVER (ORDER BY salary) AS rn,
         count(*) OVER () AS n
  FROM employees
  WHERE salary IS NOT NULL
)
SELECT avg(salary) AS median_salary
FROM ordered
WHERE rn IN ((n + 1) / 2, (n + 2) / 2);
