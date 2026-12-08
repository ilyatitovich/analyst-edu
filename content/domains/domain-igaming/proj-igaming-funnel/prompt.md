# iGaming acquisition funnel

## Case study

Growth leadership asks:

> *Where do we lose players between registration, first deposit, and a second deposit?*

Use the `igaming` dataset. Funnel steps (each a subset of the previous):

1. **Registered** — row in `players` and not self-excluded
2. **FTD** — registered players with a completed first deposit
3. **Repeat depositor** — FTD players with at least one later completed deposit

## Steps

| # | Task ID | What you produce |
| --- | --- | --- |
| 1 | `proj-igaming-funnel-s1` | Registered non-excluded players |
| 2 | `proj-igaming-funnel-s2` | FTDs among those players |
| 3 | `proj-igaming-funnel-s3` | Repeat depositors among FTDs |
| 4 | `proj-igaming-funnel-s4` | Counts + step conversion rates |

## Written conclusion (rubric)

- [ ] **Numbers** — quote all three counts and both conversion rates from step 4.
- [ ] **Biggest loss** — which transition loses more players (absolute and rate).
- [ ] **Hypothesis** — one testable reason tied to channel, bonus, or jurisdiction.
- [ ] **Caveat** — one funnel limitation.
- [ ] **Recommendation** — exactly one experiment with primary metric and ship rule.
