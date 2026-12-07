SELECT a.variant,
       count(DISTINCT a.install_id)::bigint AS assigned_users,
       count(DISTINCT p.install_id)::bigint AS payers,
       count(DISTINCT p.install_id)::numeric / nullif(count(DISTINCT a.install_id), 0) AS conversion_rate
FROM ab_assignments a
LEFT JOIN purchases p ON p.install_id = a.install_id
GROUP BY a.variant;
