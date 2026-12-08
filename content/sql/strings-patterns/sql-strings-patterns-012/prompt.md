Normalize `sessions.landing_page` before counting:

1. NULL → `'unknown'`
2. lower-case the value
3. if the value is not `/` and ends with `/`, remove the trailing slash

Then count sessions per normalized page.

Return:

- `landing_page`
- `session_count`

Row order does not matter.
