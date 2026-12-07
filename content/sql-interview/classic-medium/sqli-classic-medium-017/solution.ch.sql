SELECT emp_id, avg(amount) AS avg_amount, count() AS txn_count
FROM transactions
GROUP BY emp_id;
