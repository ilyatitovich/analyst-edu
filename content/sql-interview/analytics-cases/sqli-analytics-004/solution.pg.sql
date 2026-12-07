WITH s AS (SELECT DISTINCT user_id FROM sessions),
o AS (SELECT DISTINCT user_id FROM orders),
c AS (SELECT DISTINCT user_id FROM orders WHERE status = 'completed')
SELECT
  (SELECT count(*) FROM s)::bigint AS step1_users,
  (SELECT count(*) FROM s JOIN o USING (user_id))::bigint AS step2_users,
  (SELECT count(*) FROM s JOIN o USING (user_id) JOIN c USING (user_id))::bigint AS step3_users;
