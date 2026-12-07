SELECT
  to_char(date_trunc('month', signup_at), 'YYYY-MM') AS signup_month,
  count(*)::bigint AS signups
FROM users
GROUP BY 1
ORDER BY 1;
