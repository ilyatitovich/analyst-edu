# Arrivals and states

Lifecycle and incident streams are easier when you separate **where users are now** from **how they move**, and when you know how Poisson counts **merge** and **split**.

## Markov lifecycle

- States such as new → active → churned are linked by a **transition matrix**: each row is a probability distribution over the next state.
- Under the **Markov property**, the next state depends on the current state, not the full path that led there.
- This week’s mix of states is the **current distribution**. The **stationary distribution** is the long-run balance implied by the transitions — they need not match.

## Poisson streams

- Independent Poisson incident streams **superpose**: add the rates; the total is Poisson with the summed rate.
- Randomly labeling events from one Poisson stream (**thinning**) yields Poisson streams whose rates are share × parent rate.
- Do not invent dependence between thinned types when the split is independent of the arrival process.

Further reading (concepts, not copied text): *Introduction to Probability* (Blitzstein & Hwang), Chapters 11 and 13 (decision-level only).
