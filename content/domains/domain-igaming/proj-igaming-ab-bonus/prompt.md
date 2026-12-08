# Welcome bonus A/B readout

## Case study

CRM ran experiment **`welcome_bonus_v2`**: FTD players were assigned `control` or `treatment` welcome offers. Product asks:

> *Did treatment raise repeat-deposit conversion enough to ship?*

Use `igaming` (`ab_assignments`, `deposits`).

Definitions:

- **Assigned player** — row in `ab_assignments` with `experiment_id = 'welcome_bonus_v2'`
- **Repeat depositor** — assigned player with ≥1 **completed** deposit after `assigned_at` that is not the first-deposit flag row (any later completed deposit after assignment)
- **Conversion** — repeat depositors / assigned players

## Steps

| # | Task ID | Output |
| --- | --- | --- |
| 1 | `proj-igaming-ab-bonus-s1` | Assignment balance |
| 2 | `proj-igaming-ab-bonus-s2` | Conversion by variant |
| 3 | `proj-igaming-ab-bonus-s3` | Deposit amount per assigned player |
| 4 | `proj-igaming-ab-bonus-s4` | Absolute and relative conversion lift |

## Written conclusion (rubric)

Pick **Ship**, **Investigate SRM first**, or **Keep running**, consistent with steps 1–4. Quote balance, conversion, deposit ARPU-style metric, one validity threat, and a next step.
