# Strings and patterns

Filter and transform text with `LIKE` / `ILIKE`, regex, and string functions.

```sql
SELECT *
FROM users
WHERE email ILIKE '%@gmail.com';
```

## Patterns

- `%` any sequence, `_` one character
- Postgres: `~` / `~*` regex; ClickHouse: `match`, `like`
- `concat`, `||`, `lower`/`upper`, `trim`, `substring`/`substr`
