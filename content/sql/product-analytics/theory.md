# Product analytics SQL

Product metrics answer "how many people did what, and did they come back?". They are all counts of **distinct users** over a period, so the first decision is always the **definition**: who is active, in which time zone, over which window.

## dau-mau

A user is *active* on a day if they did a qualifying action (here: started a session).

```sql
-- Postgres
SELECT date_trunc('day', started_at)::date AS day,
       count(DISTINCT user_id) AS dau
FROM sessions GROUP BY 1;

-- ClickHouse
SELECT toDate(started_at) AS day, uniqExact(user_id) AS dau
FROM sessions GROUP BY day;
```

MAU is the same query bucketed by month. A user active on 20 days still counts **once** in MAU, so MAU is never larger than the sum of DAUs and is usually much smaller. Count users, never rows: `count(*)` gives sessions, not users.

`uniqExact` is ClickHouse's exact distinct count; plain `uniq` is approximate and may not match a Postgres `count(DISTINCT ...)`.

## stickiness

Stickiness = average DAU over a month divided by that month's MAU. It estimates what share of monthly users show up on a typical day.

```sql
WITH daily AS (...DAU per day...), monthly AS (...MAU for the month...)
SELECT 100.0 * (SELECT avg(dau) FROM daily) / (SELECT mau FROM monthly);
```

Pitfalls: mix the same activity definition in both numerator and denominator, use a calendar month for both, and do not divide a single day's DAU by a *future* MAU unless you are intentionally computing a daily series.

## retention

A **cohort** is a group of users defined by when they started (signup month, install day). *Day-N retention* asks which cohort members were active exactly N days later.

1. Cohort: users with `signup_at` in the window, with `signup_day + N` computed.
2. Activity: distinct `(user_id, day)` pairs from sessions.
3. Retained: cohort users with an activity row on their `signup_day + N`.

```sql
retention_pct = 100.0 * retained / cohort_size
```

"Exactly day N" is stricter than "on or after day N". Pick one definition and document it. Build the retained set separately and use a subquery (`SELECT count(*) FROM retained`) so users are not counted twice. Adding days to dates: `date + 7` in Postgres, `toDate(ts) + 7` in ClickHouse.

## funnels

A funnel counts how many users reach each successive step, then reports **step-to-step** conversion.

```
visited  ->  placed an order  ->  completed an order
```

Rules for a valid funnel:

- Count **distinct users** per step, not events.
- Make every step a **subset** of the previous one: `WHERE user_id IN (SELECT user_id FROM <previous step>)`.
- Put each step in its own CTE; compute rates in the final `SELECT`.

```sql
WITH s1 AS (SELECT count(DISTINCT user_id) AS n FROM sessions),
     s2 AS (SELECT count(DISTINCT user_id) AS n FROM orders
            WHERE user_id IN (SELECT user_id FROM sessions))
SELECT s1.n, s2.n, round(100.0 * s2.n / nullif(s1.n, 0), 2) FROM s1, s2;
```

ClickHouse wraps each CTE scalar with `(SELECT n FROM s1)` when you combine them in the final select.

## conversion-rate

Conversion = users who did the action / users who could have. Always report the numerator and denominator next to the rate and name the denominator ("of session users", not "of users"). The step with the biggest **absolute** loss is often not the step with the lowest **rate**; look at both before picking an experiment.

## Metric hygiene

| Question | Check |
| --- | --- |
| Which time zone defines a day? | Truncate once, consistently |
| Is "active" the same everywhere? | One definition per metric |
| Distinct users or events? | `count(DISTINCT user_id)` for people |
| Are funnel steps nested? | Subset each step on the previous one |

## arpu

ARPU (average revenue per user) needs an explicit population. A common ecommerce definition is:

```text
completed revenue / distinct users who could have converted
```

In these katas the denominator is distinct session users. Always name the denominator ("per session user", "per registered user") — different teams mean different things by "user".

## ltv

Cohort LTV averages revenue **per member of a signup cohort**, including users who never paid (revenue 0). Dropping zeros inflates LTV.

1. Define the cohort (`signup_at` window).
2. Sum completed revenue per user.
3. `AVG` over the cohort with a `LEFT JOIN` so non-buyers stay.

Early LTV is not final LTV; say which window of purchases you included.

## churn

Logo churn counts **accounts**, not seats or dollars:

```text
churned accounts / accounts that ever subscribed
```

An account is churned if it has a churned subscription row. Revenue churn (lost MRR) is a different metric — do not mix the two in one number.

