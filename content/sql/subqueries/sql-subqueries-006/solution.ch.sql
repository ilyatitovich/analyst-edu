-- ClickHouse 24.8: no correlated subqueries, so express the semi-join with IN.
SELECT user_id, email
FROM users
WHERE country = 'DE'
  AND user_id IN (
    SELECT user_id
    FROM sessions
    WHERE device = 'tablet'
  );
