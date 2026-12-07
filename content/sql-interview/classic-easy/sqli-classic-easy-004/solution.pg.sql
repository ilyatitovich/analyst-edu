SELECT (
  SELECT salary
  FROM (
    SELECT DISTINCT salary
    FROM employees
    WHERE salary IS NOT NULL
    ORDER BY salary DESC
    OFFSET 1 LIMIT 1
  ) t
) AS second_highest_salary;
