SELECT emp_id, login_date, count() AS cnt
FROM logins
GROUP BY emp_id, login_date
HAVING count() > 1;
