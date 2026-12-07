SELECT
  CASE
    WHEN score < 60 THEN '0-59'
    WHEN score < 70 THEN '60-69'
    WHEN score < 80 THEN '70-79'
    WHEN score < 90 THEN '80-89'
    ELSE '90-100'
  END AS bucket,
  count(*)::bigint AS cnt
FROM scores
GROUP BY 1;
