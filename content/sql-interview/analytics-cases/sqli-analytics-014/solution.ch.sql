SELECT (SELECT coalesce(sum(amount_usd), 0) FROM purchases)
       / nullIf((SELECT count() FROM installs), 0) AS revenue_per_install;
