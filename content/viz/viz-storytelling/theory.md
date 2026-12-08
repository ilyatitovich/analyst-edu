# Data storytelling

Clarify who decides and what you want them to do before you build charts. Lead with a single Big Idea, then structure context, tension (cost of inaction), and the ask. Match density to the mechanism: progressive reveal for a live talk; denser annotated views for a leave-behind.

**Exploratory vs explanatory.** Exploration finds the pearls; the readout shows only those findings—not every cut you tried.

**Association vs causation.** Annotate releases and coincidences honestly. Timing alone cannot rule out competing causes. Prefer rates beside totals when exposure changed.

**Narrative arc.** Opening context → what happens if nothing changes → recommended decision and uncertainty. A decision-specific headline beats a chart dump.

**Practice.** Build a bar chart titled **Acquisition mix**. From `users`, group by `country` as `country`; compute `count(*)` as `signups`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
