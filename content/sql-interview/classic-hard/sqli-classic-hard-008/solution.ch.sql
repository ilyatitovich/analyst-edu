SELECT
  multiIf(
    score < 60, '0-59',
    score < 70, '60-69',
    score < 80, '70-79',
    score < 90, '80-89',
    '90-100'
  ) AS bucket,
  count() AS cnt
FROM scores
GROUP BY bucket;
