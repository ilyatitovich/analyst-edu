SELECT txn_id, emp_id, txn_date, amount,
       SUM(amount) OVER (
         PARTITION BY emp_id
         ORDER BY txn_date, txn_id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_total
FROM transactions
WHERE emp_id <= 20
ORDER BY emp_id, txn_date, txn_id;
