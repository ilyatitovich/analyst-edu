# E-commerce funnel drop-off analysis

## Case study

You have joined the growth team of an online store. Leadership asks a simple question:

> *Where do we lose the most shoppers between visiting the store and actually buying something?*

You will analyse the `ecommerce` dataset (`users`, `sessions`, `orders`, `order_items`, `items`) as a three-step user funnel:

1. **Session** — the user visited the store (at least one row in `sessions`)
2. **Any order** — the user placed at least one order, in any status
3. **Completed order** — the user has at least one order with status `completed`

Each step is a **subset of the previous one**, so a user is only counted at step 2 if they also appear at step 1, and so on.

## Steps — complete these katas in order

| # | Task ID | What you produce |
| --- | --- | --- |
| 1 | `proj-ecommerce-funnel-s1` | Users with a session |
| 2 | `proj-ecommerce-funnel-s2` | Session users who placed any order |
| 3 | `proj-ecommerce-funnel-s3` | Session users with a completed order |
| 4 | `proj-ecommerce-funnel-s4` | All three counts plus step-to-step conversion rates |

Each step is checked automatically against reference results. The final write-up below is reviewed against a rubric.

## Written conclusion (rubric)

Write a short conclusion (5-10 sentences) that covers every item on this checklist:

- [ ] **Numbers** — quote the user count at each of the three steps and both step-to-step conversion rates from step 4.
- [ ] **Biggest loss** — state which transition (session → order, or order → completed) loses the most users, in both absolute users and percentage points.
- [ ] **Hypothesis** — give at least one plausible reason for that loss, grounded in the data you have (for example order statuses such as `cancelled` or `refunded`, devices, landing pages, or channels), and say what extra query you would run to test it.
- [ ] **Caveat** — name one limitation of this funnel (for example: no time ordering between steps, a user counted once regardless of how many sessions or orders they have, or no per-session view).
- [ ] **Recommendation** — propose **exactly one** experiment: what you would change, which funnel step it targets, the primary metric, and what result would make you ship it.

## Grading rubric

| Criterion | Full credit |
| --- | --- |
| Correct funnel numbers | All three counts and both rates match your step results |
| Correct diagnosis | Names the step with the largest drop and justifies it with the numbers |
| Quality of hypothesis | Specific, testable, tied to the dataset |
| Experiment design | One experiment, clear metric and ship criterion |
