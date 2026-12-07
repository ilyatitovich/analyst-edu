SELECT emp_id, login_date, count(*)::bigint AS cnt
FROM logins
GROUP BY emp_id, login_date
HAVING count(*) > 1;
