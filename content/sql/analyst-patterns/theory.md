# Analyst patterns

A handful of query shapes show up in almost every analysis. Learn them as templates.

## top-n-per-group

"Top 3 items per category" cannot be done with `LIMIT`. Rank rows inside each group with a window function, then filter in an outer query:

```sql
SELECT category, item_id, price
FROM (
  SELECT category, item_id, price,
         row_number() OVER (PARTITION BY category ORDER BY price DESC, item_id) AS rn
  FROM items
  WHERE is_active
) ranked
WHERE rn <= 3;
```

Window results cannot be referenced in `WHERE` of the same query level, hence the subquery. ClickHouse uses the same syntax; its booleans are `UInt8`, so write `is_active = 1`.

## tie-breaks

`row_number()` always returns distinct numbers, but if the `ORDER BY` has ties the winner is arbitrary and can change between runs. **Always add a unique column last** (`item_id`, `session_id`, ...). Use `rank()` / `dense_rank()` only when you really want ties to share a position.

## dedupe-latest

"Latest row per entity" is top-1-per-group with a descending timestamp:

```sql
row_number() OVER (PARTITION BY user_id ORDER BY started_at DESC, session_id DESC) AS rn
-- ... WHERE rn = 1
```

Postgres also offers `SELECT DISTINCT ON (user_id) ... ORDER BY user_id, started_at DESC`, and ClickHouse has `argMax(session_id, started_at)`; the window version is portable and lets you return any column.

## first-event

"First X per user" is the same pattern with an ascending order, usually after filtering the event type: filter to `status = 'completed'` *before* ranking so the first row you keep is the first completed one.

## running-total

Aggregate to the grain you want (per day), then apply a window `SUM` with an explicit frame:

```sql
sum(daily_gmv) OVER (
  ORDER BY day
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
) AS running_gmv
```

Spell out the frame. The default frame (`RANGE ... CURRENT ROW`) treats equal sort keys as peers and can surprise you.

## calendar-gaps

A `GROUP BY` can only report days that *have* rows, so a missing day never appears. To find gaps, generate the calendar and anti-join:

```sql
-- Postgres
SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d

-- ClickHouse
SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
```

Then keep calendar days that are `NOT IN (SELECT day FROM events)`.

Prefer `NOT IN` / `NOT EXISTS` for anti-joins here. In ClickHouse a `LEFT JOIN` fills unmatched right-side columns with type defaults (0, '') instead of NULL unless `join_use_nulls` is enabled, so `WHERE right.col IS NULL` does not work as in Postgres.

## sessions-per-day

A cheap sessionization proxy is counting events per user per day and keeping groups with `HAVING count(*) >= 2`. True sessionization (gap > 30 minutes starts a new session) needs `LAG` over time — the proxy is good enough to flag multi-visit users.

## Choosing a pattern

| Question | Pattern |
| --- | --- |
| Top / bottom N per group | `row_number()` + filter |
| Latest / first record per entity | `row_number()` with DESC / ASC time |
| Cumulative metric over time | `SUM() OVER (ORDER BY ... ROWS UNBOUNDED PRECEDING)` |
| Missing days | calendar + `NOT IN` |
| Repeat activity | `GROUP BY user, day HAVING count(*) >= n` |
