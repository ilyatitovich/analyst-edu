On a typical Monday, how many sessions start? Answer for every weekday.

1. Count sessions per calendar day (UTC).
2. Average those daily counts per ISO weekday (Monday = 1, ..., Sunday = 7).

Return columns:

- `weekday` — ISO weekday number 1-7
- `avg_sessions` — average sessions per day for that weekday, rounded to 2 decimals

Row order does not matter.
