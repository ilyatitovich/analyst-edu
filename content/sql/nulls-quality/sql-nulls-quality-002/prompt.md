Count sessions per landing page, but treat a missing landing page (`landing_page` IS NULL) as the text `unknown`.

Return columns:

- `page` — the landing page, or `unknown` when it is NULL
- `sessions` — number of sessions

Row order does not matter.
