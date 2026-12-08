# Classification basics

Binary outcomes need probabilities in \((0,1)\). **Logistic regression** uses a logit link on log-odds.

## Odds ratios

A coefficient \(\beta\) on the logit scale becomes a multiplicative **odds ratio** \(e^{\beta}\) after exponentiating.

## Confusion matrix metrics

Threshold probabilities into predicted classes, then count TP, FP, TN, FN:

| Metric | Formula | Emphasis |
| --- | --- | --- |
| Precision | TP / (TP + FP) | Costly false positives |
| Recall (TPR) | TP / (TP + FN) | Costly misses |
| Specificity | TN / (TN + FP) | Correct negatives |

**ROC AUC** summarizes ranking quality across thresholds. **Accuracy** is misleading when the positive class is rare.

## Operating point

The 0.5 cutoff is rarely optimal. Choose thresholds from cost, precision-recall, or capacity constraints. Imbalance tactics (weights, resampling) must not leak labels into validation.

Further reading: *Practical Statistics for Data Scientists*, Chapter 5.
