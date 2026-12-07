SELECT emp_id, salary
FROM (
  SELECT emp_id, salary,
         ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY valid_from DESC) AS rn
  FROM salary_history
  WHERE valid_from <= DATE '2024-06-30'
    AND (valid_to IS NULL OR valid_to >= DATE '2024-06-30')
) t
WHERE rn = 1;
