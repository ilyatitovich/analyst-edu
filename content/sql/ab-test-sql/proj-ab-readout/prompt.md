# Paywall A/B test readout

## Case study

The mobile game team ran experiment **`paywall_v3`**: new installs were assigned either the current paywall (`control`) or a redesigned one (`treatment`). The product manager wants a decision:

> *Should we ship the new paywall to everyone?*

You will write the SQL behind the readout using the `mobile_game` dataset (`installs`, `ab_assignments`, `sessions`, `purchases`).

Definitions used throughout:

- **Assigned install** — a row in `ab_assignments` with `experiment_id = 'paywall_v3'`
- **Purchaser** — an assigned install with at least one purchase where `is_refunded` is false
- **Conversion** — purchasers / assigned installs

## Steps — complete these katas in order

| # | Task ID | What you produce |
| --- | --- | --- |
| 1 | `proj-ab-readout-s1` | Assignment balance: counts and share per variant |
| 2 | `proj-ab-readout-s2` | Conversion rate by variant |
| 3 | `proj-ab-readout-s3` | Revenue and revenue per assigned install by variant |
| 4 | `proj-ab-readout-s4` | Absolute and relative conversion lift |

For a deeper look at step 1, the standalone kata `sql-ab-test-sql-003` computes the chi-square contribution of each variant against an expected 50/50 split.

Each step is checked automatically against reference results. The decision below is reviewed against a rubric.

## Written conclusion (rubric)

### 1. Decision (pick exactly one)

Choose one option and defend it in 3-6 sentences:

- **A. Ship** — assignment is balanced, treatment converts better, and the revenue picture agrees.
- **B. Investigate a sample ratio mismatch first** — the observed split deviates from the intended 50/50 design, so the outcome numbers cannot be trusted yet.
- **C. Underpowered — keep running** — the split is fine, but the observed difference is too small or too noisy to call.

Your choice must be consistent with the numbers from steps 1-4. The expected shares are 50% / 50%; a chi-square statistic above about 3.84 (1 degree of freedom) is evidence of a mismatch.

### 2. Checklist

- [ ] **Balance** — quote the assigned count and share for each variant, and say whether the split matches the design.
- [ ] **Conversion** — quote both conversion rates and state the absolute lift (percentage points) and relative lift (%).
- [ ] **Revenue** — quote revenue per assigned install for each variant and say whether it agrees with the conversion story.
- [ ] **Caveat** — name one threat to validity (for example SRM, no confidence interval or significance test in this SQL, purchases counted at any time rather than after assignment, or novelty effects).
- [ ] **Next step** — say what you would do next (a follow-up query, a longer run, a debugging task for the assignment service, or a rollout plan).

## Grading rubric

| Criterion | Full credit |
| --- | --- |
| Decision consistent with data | The option chosen follows from the balance check and the lift |
| Numbers quoted correctly | Values match your step results |
| Validity awareness | Identifies at least one realistic threat and its implication |
| Actionable next step | Concrete and proportional to the evidence |
