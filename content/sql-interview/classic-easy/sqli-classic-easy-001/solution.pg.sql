SELECT name, count(*)::bigint AS name_count
FROM employees
GROUP BY name
HAVING count(*) > 1;
