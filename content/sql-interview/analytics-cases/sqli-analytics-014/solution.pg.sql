SELECT (SELECT COALESCE(SUM(amount_usd), 0) FROM purchases)
       / NULLIF((SELECT count(*) FROM installs), 0) AS revenue_per_install;
