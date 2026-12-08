# Probability models

Pick a **counting story** before you pick a formula. Order, replacement, and whether success chance stays fixed change the model.

## Counting

- **Permutations** care about order; **combinations** do not.
- Sampling **without replacement** from a finite list changes later odds — earlier draws deplete the pool.
- When every equally likely outcome is listed, probability is favorable counts over total counts.

## Named discrete models

| Model | Story |
| --- | --- |
| Hypergeometric | Fixed draws from a finite labeled list (no replacement) |
| Binomial | Independent trials with stable success probability \(p\) |
| Geometric | Trials until the **first** success |
| Negative Binomial | Trials until the \(r\)-th success |
| Poisson(\(\lambda = np\)) | Many trials, tiny \(p\), rare counts |

Prefer **Hypergeometric** over Binomial when the population is small and draws remove items. Prefer **Poisson** when \(n\) is large, \(p\) is small, and you care about rare event counts.

## Indicators and nonlinear transforms

- An **indicator** is 1 when an event happens and 0 otherwise; \(E[I] = P(\text{event})\).
- **Linearity** lets you sum expected indicator counts even when events overlap.
- \(E[g(X)]\) is generally **not** \(g(E[X])\). Average a nonlinear rate from totals or the correct mixture, not by pushing the mean through \(g\).

## PMF vs CDF

For a discrete count, the **PMF** answers \(P(X = k)\). The **CDF** answers \(P(X \le k)\). Match the question to the object.

Further reading (concepts, not copied text): *Introduction to Probability* (Blitzstein & Hwang), Chapters 1, 3–4.
