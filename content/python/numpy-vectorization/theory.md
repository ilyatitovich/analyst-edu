# NumPy vectorization

A Boolean array is a row-wise predicate. Reduce the mask to a count or share without iterating in Python. Prefer array ops and `np.where` over per-element loops.

## Patterns

- Build `a = series.dropna().to_numpy()` when the population is nonmissing values only.
- Clip with `np.minimum` / quantiles; z-scores and squared deviations stay vectorized.
- `np.where(condition, x, y)` is the array form of a ternary—useful for capped or thresholded metrics.

Broadcasting lets a scalar or aligned array apply to every element; that is the usual win over a `for` row loop.

**Practice.** Clip tails, score extremes, count the middle half, and threshold with `np.where`.
