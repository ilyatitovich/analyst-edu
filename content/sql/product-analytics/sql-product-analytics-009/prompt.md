**Returnship** (repeat purchase) asks whether someone came back at least once after a defining event.

Define each user's **first completed order day** (`status = 'completed'`). Keep users whose first completed order day falls in **H1 2025**.

A user shows returnship if they have at least one **later** completed order whose UTC day is between 1 and 90 days after that first order day.

Return one row:

- `cohort_size`
- `returned`
- `returnship_pct` — `100 * returned / cohort_size`, rounded to 2 decimals
