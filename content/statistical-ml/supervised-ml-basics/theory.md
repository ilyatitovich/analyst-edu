# Supervised statistical ML

These methods predict labels or values from features. Prefer them when relationships are nonlinear and you care about accuracy more than a single equation.

## K-nearest neighbors

Predict from the labels of the **k** closest training rows. **Scale features** before distance metrics; tune k on validation data.

## Trees and ensembles

- **Decision trees** partition feature space with impurity-reducing splits; deep trees overfit — limit depth or leaf size.
- **Bagging / random forests** average many trees; feature randomness decorrelates trees. Importance scores are associative, not causal.
- **Boosting** fits stages to residual error with shrinkage and early stopping to control overfit.

Use holdout or cross-validation. Feature importance ≠ license to claim causation.

Further reading: *Practical Statistics for Data Scientists*, Chapter 6.
