SELECT a.emp_id, a.valid_from AS valid_from_a, b.valid_from AS valid_from_b
FROM salary_history a
JOIN salary_history b
  ON a.emp_id = b.emp_id
 AND a.valid_from < b.valid_from
 AND a.valid_from <= COALESCE(b.valid_to, DATE '9999-12-31')
 AND b.valid_from <= COALESCE(a.valid_to, DATE '9999-12-31');
