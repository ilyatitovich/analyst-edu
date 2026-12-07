WITH days AS (
  SELECT DISTINCT emp_id, login_date
  FROM logins
),
marked AS (
  SELECT emp_id, login_date,
         login_date - (ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY login_date))::int AS grp
  FROM days
),
streaks AS (
  SELECT emp_id, count(*) AS streak_len
  FROM marked
  GROUP BY emp_id, grp
)
SELECT DISTINCT emp_id
FROM streaks
WHERE streak_len >= 3;
