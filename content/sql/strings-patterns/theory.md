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

## json

Event tables often store flexible attributes in a JSON column (`properties`).

| Goal | Postgres | ClickHouse |
| --- | --- | --- |
| Text field | `properties->>'source'` | `JSONExtractString(properties, 'source')` |
| Typed field | `(properties->>'n')::int` | `JSONExtractInt(properties, 'n')` |

Extract in `SELECT` / `GROUP BY` like any other column. Prefer promoted columns when a key is queried constantly.

## unnest

Arrays and path segments need to be **exploded** to one row per element:

```sql
-- Postgres
SELECT unnest(string_to_array(trim(BOTH '/' FROM path), '/')) AS segment

-- ClickHouse
SELECT arrayJoin(splitByChar('/', trim(BOTH '/' FROM path))) AS segment
```

`CROSS JOIN LATERAL unnest(...)` (Postgres) and `arrayJoin` (ClickHouse) multiply rows; aggregate afterward if you need counts per element.

## parse-normalize

Before you `GROUP BY` messy strings:

1. **Parse** — `split_part` / `splitByChar`, `position`, `substring` to pull a stable key from a path, campaign, or code.
2. **Normalize** — `lower`/`upper`, `trim`, `replace`, strip trailing slashes, map NULL to a label.

Count the cleaned key. SQL is the right place for that shaping.

## When to stop

Topic models, sentiment, and open-ended semantic clustering belong in an NLP library or model **after** SQL cleans and exports the text. Pattern-matching every phrase with `LIKE` does not scale into real language understanding.

