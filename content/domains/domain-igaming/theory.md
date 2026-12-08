# iGaming product analytics

iGaming (online casino / sportsbook) analytics centres on **player value**, **acquisition quality**, and **responsible gaming** constraints.

## Core metrics

- **FTD (first-time depositor)** — new players who deposit for the first time.
- **GGR (gross gaming revenue)** — stakes minus player winnings before bonuses.
- **NGR (net gaming revenue)** — GGR after bonuses, rebates, and similar costs.
- **Hold %** — GGR as a percent of stakes; compare casino vs sports carefully.
- **Bonus cost efficiency** — NGR per dollar of bonus cost.
- **Reactivation rate** — lapsed depositors who return after a quiet gap.
- **VIP share of GGR** — concentration of revenue in the top player tier.
- **Active players** — players with a qualifying bet or login in the period.

## Sandbox tables (`igaming`)

- `players` — registration, channel, jurisdiction, self-exclusion flag
- `deposits` — amounts, status, `is_first_deposit`
- `ab_assignments` — experiment assignments (e.g. welcome bonus tests)
- `bets` — stake / winnings by product (casino vs sports)
- `bonuses` — promotional cost used in NGR

## Analyst habits

- Separate acquisition (FTD, CPA) from engagement (active players, bets).
- Bonus cost belongs in NGR conversations — GGR alone overstates health.
- Always flag jurisdiction and responsible-gaming filters in definitions.
- Segment hold and contribution by product before declaring a market healthy.
