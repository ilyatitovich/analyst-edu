# Window functions: LAG/LEAD and frames

## `LAG` and `LEAD`

`LAG(x, offset, default)` reads `x` from `offset` rows **before** the current row in the window order; `LEAD` reads from rows **after**. Without a default the missing neighbour is `NULL`.

```sql
SELECT order_date,
       order_count,
       LAG(order_count, 1, 0) OVER (ORDER BY order_date) AS prev_day_count
FROM daily;
```

Use `PARTITION BY` to keep neighbours inside a group (e.g. per user or per install):

```sql
LEAD(started_at) OVER (PARTITION BY user_id ORDER BY started_at, session_id)
```

"Previous row" means previous in the window order. If a day has no orders it is simply absent from the daily series, so the previous row may be several calendar days earlier.

## Frames

An aggregate with `OVER (ORDER BY ...)` is computed over a **frame**: the subset of the partition around the current row.

```sql
SUM(x) OVER (
  ORDER BY d
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW   -- running total
)

AVG(x) OVER (
  ORDER BY d
  ROWS BETWEEN 6 PRECEDING AND CURRENT ROW           -- 7-row moving average
)
```

- `ROWS` counts physical rows. `RANGE` groups rows that tie on the `ORDER BY` value, which can silently change a running total when timestamps repeat.
- Be explicit with `ROWS`, and make the `ORDER BY` unique (add an id) when ties are possible.
- Near the start of the partition a `6 PRECEDING` frame is simply shorter; `AVG` uses the rows available.

## Patterns

| Goal | Pattern |
| --- | --- |
| Previous value | `LAG(x, 1, default) OVER (...)` |
| Change vs previous | `x - LAG(x, 1, x) OVER (ORDER BY d)` (first row change = 0) |
| Running total | `SUM(x) OVER (ORDER BY d ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)` |
| Moving average | `AVG(x) OVER (ORDER BY d ROWS BETWEEN N-1 PRECEDING AND CURRENT ROW)` |
| Running total per group | add `PARTITION BY group_id` |

Aggregate to one row per period (a CTE) **before** applying the window, so the window runs over the daily series and not over raw events.


## first-last-value

`FIRST_VALUE(x)` / `LAST_VALUE(x)` return a column from the first / last row of the window frame.

```sql
FIRST_VALUE(name) OVER (
  PARTITION BY category
  ORDER BY price DESC, item_id
)
```

**Trap:** with `ORDER BY`, the default frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. `LAST_VALUE` then returns the *current* row, not the last row of the partition. Expand the frame:

```sql
LAST_VALUE(name) OVER (
  PARTITION BY category
  ORDER BY price DESC, item_id
  ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
)
```

## Dialect notes

| Topic | PostgreSQL | ClickHouse 24.8 |
| --- | --- | --- |
| Previous / next row | `LAG` / `LEAD` | `lagInFrame` / `leadInFrame` (plain `lag`/`lead` arrive in 25.8) |
| Frame needed for lag/lead | no | yes: add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` |
| Missing neighbour | `NULL` unless a default is given | the type's default (`0`, `1970-01-01`, ...) unless a default is given — always pass one |
| Running `SUM` / moving `AVG` | `ROWS BETWEEN ...` | same syntax (write `sum`, `avg`) |
| Date from timestamp | `DATE(ts)` | `toDate(ts)` |
| `count()` result | `bigint` (signed) | `UInt64` — cast to `Int64` before subtracting |
| Seconds between timestamps | `EXTRACT(EPOCH FROM b - a)` | `dateDiff('second', a, b)` |
