SELECT a.variant,
       uniqExact(a.install_id) AS assigned_users,
       uniqExact(p.install_id) AS payers,
       if(assigned_users = 0, NULL, payers / assigned_users) AS conversion_rate
FROM ab_assignments a
LEFT JOIN purchases p ON p.install_id = a.install_id
GROUP BY a.variant;
