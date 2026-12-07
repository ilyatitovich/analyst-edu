# SELECT and WHERE

Start every analysis by projecting the columns you need and filtering rows early.

```sql
SELECT column_a, column_b
FROM some_table
WHERE condition;
```

Use aggregates without `GROUP BY` when you want a single summary over the filtered set.
