# GROUP BY and HAVING

`GROUP BY` collapses rows that share the same key. Filter groups with `HAVING` after aggregation.

```sql
SELECT category, COUNT(*) AS n
FROM items
WHERE is_active
GROUP BY category
HAVING COUNT(*) >= 10;
```
