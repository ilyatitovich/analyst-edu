# Regression basics

Linear regression models \(E[Y \mid X]\) with a weighted sum of predictors.

## Simple and multiple OLS

- Fitted value \(\hat{y}\); **residual** \(y - \hat{y}\).
- OLS minimizes the sum of squared residuals.
- Slope \(\beta_1\): expected change in \(Y\) for a one-unit change in \(X\), under the model form — association, not automatic causation.

## Prediction vs explanation

Forecasting prioritizes out-of-sample accuracy. Explanation prioritizes stable, interpretable coefficients. They are different goals.

## Factors and structure

- Encode categories with **dummy variables** (drop a baseline level).
- **Correlated predictors** make individual coefficients unstable (multicollinearity).
- **Confounders** bias slopes if omitted; **interactions** let effects differ by group.

## Extrapolation

Predictions far outside the training support of \(X\) are speculative — linear trends need not continue.

Further reading: *Practical Statistics for Data Scientists*, Chapter 4.
