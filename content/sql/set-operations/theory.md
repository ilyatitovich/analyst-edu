# Set operations

Combine query results vertically:

```sql
SELECT user_id FROM sessions
UNION
SELECT user_id FROM orders;
```

- `UNION` distinct, `UNION ALL` keep duplicates
- `INTERSECT` rows in both
- `EXCEPT` rows in the first not in the second
- Column counts and types must match
