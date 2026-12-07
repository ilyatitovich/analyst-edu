Treat each `sessions.landing_page` that starts with `/category/` as a path, and **explode** it into path segments.

Examples:

- `/category/electronics` → `category`, `electronics`
- `/category/fashion` → `category`, `fashion`

Count how often each segment appears after exploding (one session contributes one count per segment).

Return columns:

- `segment`
- `segment_count`

Ignore NULL or empty landing pages and any page that does not start with `/category/`. Row order does not matter.
