#!/usr/bin/env python3
"""Deterministic finance / GL dataset."""

from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.dates import parse_iso  # noqa: E402
from lib.io_util import write_csv, write_json  # noqa: E402

ACCOUNT_DEFS = [
    ("4000", "Product Revenue", "revenue", None),
    ("4100", "Services Revenue", "revenue", None),
    ("5000", "Cost of Goods Sold", "cogs", None),
    ("6000", "Sales & Marketing", "opex", None),
    ("6100", "Paid Ads", "opex", 4),
    ("6200", "R&D", "opex", None),
    ("7000", "G&A", "opex", None),
]
SEGMENTS = np.array(["enterprise", "smb", "self_serve"])
DEPTS = np.array(["Sales", "Marketing", "Engineering", "Finance", "Ops"])


def generate(out_dir: Path, variant: dict[str, Any], scale: dict[str, int]) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"]).date().replace(day=1)
    end = parse_iso(variant["end"]).date().replace(day=1)
    n_entries = int(scale.get("gl_entries", 8_000))
    n_centres = int(scale.get("cost_centres", 12))

    accounts = []
    for i, (code, name, atype, parent) in enumerate(ACCOUNT_DEFS, start=1):
        accounts.append(
            {
                "account_id": i,
                "code": code,
                "name": name,
                "account_type": atype,
                "parent_account_id": parent,
            }
        )

    centres = [
        {
            "cost_centre_id": i,
            "name": f"CC-{i:02d}",
            "department": str(DEPTS[(i - 1) % len(DEPTS)]),
        }
        for i in range(1, n_centres + 1)
    ]

    months: list[date] = []
    cur = start
    while cur <= end:
        months.append(cur)
        if cur.month == 12:
            cur = date(cur.year + 1, 1, 1)
        else:
            cur = date(cur.year, cur.month + 1, 1)

    revenue_rows = []
    mid = 1
    for m in months:
        for segment in SEGMENTS:
            base = float(rng.uniform(80_000, 250_000))
            if m.month >= 10:
                base *= float(effects["seasonality_q4"])
            margin = float(effects["gross_margin"])
            cogs = base * (1.0 - margin) * rng.uniform(0.95, 1.05)
            revenue_rows.append(
                {
                    "month_id": mid,
                    "period_month": m.isoformat(),
                    "segment": str(segment),
                    "revenue_usd": round(base, 2),
                    "cogs_usd": round(cogs, 2),
                }
            )
            mid += 1

    budgets = []
    bid = 1
    opex_accounts = [a for a in accounts if a["account_type"] == "opex"]
    for m in months:
        for acct in opex_accounts:
            for cc in centres[:6]:
                base = float(rng.uniform(5_000, 40_000))
                budgets.append(
                    {
                        "budget_id": bid,
                        "account_id": acct["account_id"],
                        "cost_centre_id": cc["cost_centre_id"],
                        "period_month": m.isoformat(),
                        "budget_usd": round(base, 2),
                    }
                )
                bid += 1

    entries = []
    for i in range(1, n_entries + 1):
        acct = accounts[int(rng.integers(0, len(accounts)))]
        m = months[int(rng.integers(0, len(months)))]
        day = m + timedelta(days=int(rng.integers(0, 27)))
        amount = float(rng.uniform(100, 15_000))
        if acct["account_type"] == "opex" and rng.random() < 0.25:
            amount *= 1.0 + float(effects["budget_overrun_pct"])
        if acct["account_type"] == "revenue":
            amount = abs(amount) * rng.uniform(2, 8)
        entries.append(
            {
                "entry_id": i,
                "account_id": acct["account_id"],
                "cost_centre_id": int(rng.integers(1, n_centres + 1))
                if acct["account_type"] == "opex"
                else None,
                "entry_date": day.isoformat(),
                "amount_usd": round(amount, 2),
                "memo": f"{acct['name']} entry",
            }
        )

    out_dir.mkdir(parents=True, exist_ok=True)
    write_csv(
        out_dir / "accounts.csv",
        accounts,
        ["account_id", "code", "name", "account_type", "parent_account_id"],
    )
    write_csv(
        out_dir / "cost_centres.csv",
        centres,
        ["cost_centre_id", "name", "department"],
    )
    write_csv(
        out_dir / "gl_entries.csv",
        entries,
        [
            "entry_id",
            "account_id",
            "cost_centre_id",
            "entry_date",
            "amount_usd",
            "memo",
        ],
    )
    write_csv(
        out_dir / "budgets.csv",
        budgets,
        [
            "budget_id",
            "account_id",
            "cost_centre_id",
            "period_month",
            "budget_usd",
        ],
    )
    write_csv(
        out_dir / "monthly_revenue.csv",
        revenue_rows,
        ["month_id", "period_month", "segment", "revenue_usd", "cogs_usd"],
    )
    manifest = {
        "variant": variant["name"],
        "domain": "finance",
        "row_counts": {
            "accounts": len(accounts),
            "cost_centres": len(centres),
            "gl_entries": len(entries),
            "budgets": len(budgets),
            "monthly_revenue": len(revenue_rows),
        },
        "effects": effects,
    }
    write_json(out_dir / "manifest.json", manifest)
    return manifest
