SELECT
  if(length(groupArray(salary)) >= 2, arrayElement(groupArray(salary), 2), NULL) AS second_highest_salary
FROM (
  SELECT salary
  FROM employees
  WHERE salary IS NOT NULL
  GROUP BY salary
  ORDER BY salary DESC
  LIMIT 2
);
