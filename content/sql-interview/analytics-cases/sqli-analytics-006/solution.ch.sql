SELECT variant,
       count() AS users,
       users / sum(users) OVER () AS share
FROM ab_assignments
GROUP BY variant;
