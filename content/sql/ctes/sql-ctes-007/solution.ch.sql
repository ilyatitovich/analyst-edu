-- Explicit UInt64 on the anchor keeps the column types identical in both branches.
WITH RECURSIVE seq AS (
  SELECT toUInt64(1) AS n, toUInt64(1) AS running_total
  UNION ALL
  SELECT n + 1, running_total + n + 1
  FROM seq
  WHERE n < 10
)
SELECT n, running_total
FROM seq;
