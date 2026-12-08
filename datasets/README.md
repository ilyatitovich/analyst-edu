# Datasets

Deterministic synthetic generators for the Analyst Edu sandboxes.

| Domain | Postgres + ClickHouse schemas | Injected effects |
| --- | --- | --- |
| `ecommerce` | users, items, orders, order_items, sessions | Q4 order uplift, Electronics price bias |
| `saas` | plans, accounts, subscriptions, invoices, events | Churn spike month, enterprise mix |
| `mobile_game` | installs, ab_assignments, sessions, purchases | A/B lift; `v2` also injects SRM |
| `igaming` | players, deposits, ab_assignments, bets, bonuses | House edge + bonus cost share; welcome-bonus A/B; `v2` raises bonus burn / FTD rate + SRM |

Each domain has a visible variant and a hidden `*_v2` variant (different seed + effect params) so hardcoded answers fail checker tests.

## Layout

```
datasets/<domain>/
  schema.postgres.sql
  schema.clickhouse.sql
  generate.py
  variants/default.json
  variants/v2.json
```

## Local generate (no Docker load)

```bash
python3 -m venv datasets/.venv
datasets/.venv/bin/pip install -r datasets/requirements.txt
datasets/.venv/bin/python datasets/generate_all.py --scale dev --out datasets/out
datasets/.venv/bin/python datasets/tests/test_determinism.py
```

## Load via Compose

```bash
docker compose up -d pg-sandbox clickhouse
docker compose run --rm dataset-loader
```

`DATASET_SCALE=full` generates production-like volumes (millions of event rows). Default is `dev`.
