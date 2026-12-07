WITH RECURSIVE seq AS (
  SELECT 1::bigint AS n, 1::bigint AS running_total
  UNION ALL
  SELECT n + 1, running_total + n + 1
  FROM seq
  WHERE n < 10
)
SELECT n, running_total
FROM seq;
