SELECT
  formatDateTime(toStartOfMonth(signup_at), '%Y-%m') AS signup_month,
  count() AS signups
FROM users
GROUP BY signup_month
ORDER BY signup_month;
