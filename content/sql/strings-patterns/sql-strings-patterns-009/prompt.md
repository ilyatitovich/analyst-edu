SaaS `events.properties` stores a JSON object. Every event has a string field `source` (for example `web` or `api`).

Count events by that JSON field.

Return columns:

- `source` — `properties.source`
- `event_count` — number of events

Row order does not matter.
