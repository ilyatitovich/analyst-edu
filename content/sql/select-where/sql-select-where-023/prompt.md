In the mobile game dataset, `sessions.duration_sec` stores session length in whole seconds. The game designers think in minutes.

For sessions that reached the top level (`level_reached = 79`) **and** lasted at least 30 minutes (`duration_sec >= 1800`), return:

- `session_id`
- `duration_sec`
- `duration_min`: the duration in minutes, rounded to 2 decimal places (for example 1830 seconds is `30.5`)

Row order does not matter.
