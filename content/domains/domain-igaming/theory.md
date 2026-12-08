# iGaming product analytics

iGaming (online casino / sportsbook) analytics centres on **player value**, **acquisition quality**, and **responsible gaming** constraints.

## Core metrics

- **FTD (first-time depositor)** — new players who deposit for the first time.
- **GGR (gross gaming revenue)** — stakes minus player winnings before bonuses.
- **NGR (net gaming revenue)** — GGR after bonuses, rebates, and similar costs.
- **Active players** — players with a qualifying bet or login in the period.

## Sandbox tables (`igaming`)

- `players` — registration, channel, jurisdiction, self-exclusion flag
- `deposits` — amounts, status, `is_first_deposit`
- `bets` — stake / winnings by product (casino vs sports)
- `bonuses` — promotional cost used in NGR

## Analyst habits

- Separate acquisition (FTD, CPA) from engagement (active players, bets).
- Bonus cost belongs in NGR conversations — GGR alone overstates health.
- Always flag jurisdiction and responsible-gaming filters in definitions.

