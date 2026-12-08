# Probability fundamentals

Separate **population parameters** (unknown truths) from **sample statistics** (computed from data).

## Core rules

- Complement: \(P(\text{not } A) = 1 - P(A)\).
- Addition: \(P(A \cup B) = P(A) + P(B) - P(A \cap B)\).
- Independence: \(P(A \cap B) = P(A)P(B)\).
- Conditional: \(P(A \mid B) = P(A \cap B) / P(B)\) — always recompute the denominator.

## Expectation and variance

- Linearity of expectation always holds; variance adds for **independent** sums.
- Base rates matter: a sensitive test on a rare event still yields many false positives (PPV depends on prevalence).

## Sampling unit

If you sample sessions but conclude about users, frequent users are overrepresented. Match the sample design to the estimand.

Further reading: *Practical Statistics for Data Scientists*, Chapters 1–2 (probability in EDA / sampling context).
