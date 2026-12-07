WITH days AS (
  SELECT DISTINCT emp_id, login_date FROM logins WHERE emp_id <= 50
),
lagged AS (
  SELECT emp_id, login_date,
         LAG(login_date) OVER (PARTITION BY emp_id ORDER BY login_date) AS prev_login
  FROM days
)
SELECT emp_id, login_date, prev_login,
       (login_date - prev_login) AS gap_days
FROM lagged
WHERE prev_login IS NOT NULL
  AND (login_date - prev_login) >= 7;
