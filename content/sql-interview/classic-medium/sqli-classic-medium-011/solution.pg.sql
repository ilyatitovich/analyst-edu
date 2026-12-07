SELECT emp_id, salary, valid_from, valid_to
FROM (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY valid_from DESC) AS rn
  FROM salary_history
) t
WHERE rn = 1;
