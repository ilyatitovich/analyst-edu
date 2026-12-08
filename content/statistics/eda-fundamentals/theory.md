# EDA fundamentals

Start every analysis by understanding **location**, **scale**, **shape**, and **association** before fitting models.

## Location and scale

- **Mean** is pulled by extremes; **median** and trimmed means are more robust for skewed metrics (revenue, session length).
- **Variance / standard deviation** measure average squared spread; **IQR** (Q3 − Q1) is a robust alternative.
- Always state the **unit of analysis** (user, session, order). Mixing grains invents fake precision.

## Shape

- Right-skewed: mean > median (long high tail). Left-skewed: mean < median.
- Report a typical value **and** a tail summary (p90/p99) when decisions care about extremes.

## Association

- **Correlation** summarizes linear co-movement (−1 to 1). Magnitude matters as much as sign.
- Correlation is **not** causation: shared trends, seasonality, and confounders create spurious links.
- For two numerics use scatter / hexbin; for category vs numeric use grouped summaries or boxplots.

## Expected value

For discrete outcomes, \(E[X] = \sum x\,P(x)\). It is a probability-weighted average, not “the most likely value.”

Further reading (concepts, not copied text): *Practical Statistics for Data Scientists*, Chapter 1.
