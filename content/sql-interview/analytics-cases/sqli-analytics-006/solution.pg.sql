SELECT variant,
       count(*)::bigint AS users,
       count(*)::numeric / sum(count(*)) OVER () AS share
FROM ab_assignments
GROUP BY variant;
