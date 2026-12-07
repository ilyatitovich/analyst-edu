WITH s AS (SELECT DISTINCT user_id FROM sessions),
o AS (SELECT DISTINCT user_id FROM orders),
c AS (SELECT DISTINCT user_id FROM orders WHERE status = 'completed')
SELECT
  (SELECT count() FROM s) AS step1_users,
  (SELECT count() FROM s INNER JOIN o USING (user_id)) AS step2_users,
  (SELECT count() FROM s INNER JOIN o USING (user_id) INNER JOIN c USING (user_id)) AS step3_users;
