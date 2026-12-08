# Dependence and mixtures

Overall metrics are often **mixtures** of segments. Dependence changes how variances add. Stabilization of averages and the shape of sampling distributions are different theorems.

## Mixing with conditioning

- **Law of total probability:** overall \(P(A) = \sum P(A \mid S_i)\,P(S_i)\).
- **Law of total expectation:** overall mean = mix of segment means by segment weight.
- **Law of total variance:** total spread = average within-segment variance **plus** variance of the segment means (mix shift).
- Events can be **conditionally independent** inside a segment yet dependent in the pooled population.

## Joint structure

- \(\mathrm{Var}(X+Y) = \mathrm{Var}(X)+\mathrm{Var}(Y)+2\,\mathrm{Cov}(X,Y)\). Positive covariance inflates the total.
- **Uncorrelated** (\(\mathrm{Cov}=0\)) is weaker than **independent**, except in special cases such as jointly normal variables.
- Outcomes that must fall in exactly one of several categories are **Multinomial** — not independent Binomials.

## Waiting times and uncertain rates

- **Exponential** waits are memoryless: remaining time does not depend on time already waited. Many product waits age, so the story fails.
- A single conversion fraction can hide uncertainty about the underlying rate; a **Beta**-like view treats the rate as random rather than known.

## LLN vs CLT vs Chebyshev

- **LLN:** with more i.i.d. data, the sample mean settles near the true mean.
- **CLT:** that sample mean’s sampling distribution becomes roughly normal for large \(n\).
- **Chebyshev:** a distribution-free bound using only mean and variance — usually loose.

Further reading (concepts, not copied text): *Introduction to Probability* (Blitzstein & Hwang), Chapters 2, 5, 7–10.
