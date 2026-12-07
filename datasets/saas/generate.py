#!/usr/bin/env python3
"""Deterministic SaaS dataset generator (accounts, plans, subscriptions, invoices, events)."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.dates import UTC, fmt_ts, parse_iso, random_timestamps  # noqa: E402
from lib.io_util import load_json, write_csv, write_json  # noqa: E402
from lib.scale import SaasScale, get_scale  # noqa: E402


def _add_months(value: datetime, months: int = 1) -> datetime:
    """Advance calendar months while clamping to a valid day."""
    year = value.year + (value.month - 1 + months) // 12
    month = (value.month - 1 + months) % 12 + 1
    # Use day 1 for subscription hazard cursor / invoice cadence.
    return value.replace(year=year, month=month, day=1)

COUNTRIES = np.array(["US", "GB", "DE", "FR", "NL", "CA", "AU", "SG", "IN", "BR"])
INDUSTRIES = np.array(["saas", "fintech", "retail", "healthcare", "education", "media", "other"])
EVENT_NAMES = np.array(
    ["login", "feature_used", "invite_sent", "billing_portal", "seat_added", "api_call", "export"]
)

PLANS = [
    {"plan_id": 1, "plan_code": "free", "name": "Free", "monthly_price": 0.0, "seats_included": 1},
    {"plan_id": 2, "plan_code": "starter", "name": "Starter", "monthly_price": 29.0, "seats_included": 5},
    {"plan_id": 3, "plan_code": "growth", "name": "Growth", "monthly_price": 99.0, "seats_included": 20},
    {"plan_id": 4, "plan_code": "enterprise", "name": "Enterprise", "monthly_price": 499.0, "seats_included": 100},
]


def generate(out_dir: Path, variant: dict[str, Any], scale: SaasScale) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"])
    end = parse_iso(variant["end"])

    plans = [dict(p) for p in PLANS]
    accounts = _accounts(rng, scale["accounts"], start, end)
    subscriptions, sub_truth = _subscriptions(
        rng,
        accounts,
        plans,
        start,
        end,
        float(effects["enterprise_share"]),
        str(effects["churn_spike_month"]),
        float(effects["churn_spike_multiplier"]),
    )
    invoices = _invoices(rng, subscriptions, start, end, scale["invoices"])
    events = _events(rng, accounts, scale["events"], start, end)

    write_csv(
        out_dir / "plans.csv",
        plans,
        ["plan_id", "plan_code", "name", "monthly_price", "seats_included"],
    )
    write_csv(
        out_dir / "accounts.csv",
        accounts,
        ["account_id", "company_name", "country", "industry", "created_at"],
    )
    write_csv(
        out_dir / "subscriptions.csv",
        subscriptions,
        ["subscription_id", "account_id", "plan_id", "status", "started_at", "ended_at", "mrr"],
    )
    write_csv(
        out_dir / "invoices.csv",
        invoices,
        ["invoice_id", "account_id", "subscription_id", "issued_at", "amount", "status"],
    )
    write_csv(
        out_dir / "events.csv",
        events,
        ["event_id", "account_id", "event_name", "event_at", "properties"],
    )

    manifest = {
        "domain": "saas",
        "variant": variant["name"],
        "seed": variant["seed"],
        "scale": scale,
        "effects": effects,
        "row_counts": {
            "plans": len(plans),
            "accounts": len(accounts),
            "subscriptions": len(subscriptions),
            "invoices": len(invoices),
            "events": len(events),
        },
        "truth": sub_truth,
    }
    write_json(out_dir / "manifest.json", manifest)
    return manifest


def _accounts(rng: np.random.Generator, n: int, start, end) -> list[dict[str, Any]]:
    created = random_timestamps(rng, n, start, end - timedelta(days=30))
    countries = rng.choice(COUNTRIES, size=n)
    industries = rng.choice(INDUSTRIES, size=n)
    rows = []
    for i in range(n):
        rows.append(
            {
                "account_id": i + 1,
                "company_name": f"Company {i + 1}",
                "country": countries[i],
                "industry": industries[i],
                "created_at": fmt_ts(created[i]),
            }
        )
    return rows


def _subscriptions(
    rng: np.random.Generator,
    accounts: list[dict[str, Any]],
    plans: list[dict[str, Any]],
    start,
    end,
    enterprise_share: float,
    churn_spike_month: str,
    churn_spike_multiplier: float,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    plan_by_code = {p["plan_code"]: p for p in plans}
    n = len(accounts)
    # Plan mix: free/starter/growth/enterprise
    non_ent = 1.0 - enterprise_share
    plan_codes = rng.choice(
        ["free", "starter", "growth", "enterprise"],
        size=n,
        p=[0.25 * non_ent / 0.88, 0.35 * non_ent / 0.88, 0.28 * non_ent / 0.88, enterprise_share],
    )

    spike_year, spike_month = map(int, churn_spike_month.split("-"))
    spike_start = datetime(spike_year, spike_month, 1, tzinfo=UTC)
    rows: list[dict[str, Any]] = []

    for i, account in enumerate(accounts):
        plan = plan_by_code[str(plan_codes[i])]
        created = datetime.strptime(account["created_at"][:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC)
        started = created + timedelta(days=int(rng.integers(0, 14)))
        if started >= end:
            started = end - timedelta(days=1)

        # Quiet baseline churn (~1%/month). Spike month is injected afterward.
        status = "active"
        ended_at = None
        months = max(1, int((end - started).days / 30))
        cursor = started
        for _ in range(months):
            month_key = f"{cursor.year:04d}-{cursor.month:02d}"
            hazard = 0.01
            if plan["plan_code"] == "free":
                hazard *= 1.4
            # Skip natural churn in the spike month so the injected spike stays clean.
            if month_key == churn_spike_month:
                hazard = 0.0
            if rng.random() < hazard and cursor > started + timedelta(days=20):
                status = "churned"
                ended_at = cursor + timedelta(days=int(rng.integers(1, 20)))
                break
            cursor = _add_months(cursor, 1)
            if cursor >= end:
                break

        rows.append(
            {
                "subscription_id": i + 1,
                "account_id": account["account_id"],
                "plan_id": plan["plan_id"],
                "status": status,
                "started_at": fmt_ts(started),
                "ended_at": fmt_ts(ended_at) if ended_at else None,
                "mrr": float(plan["monthly_price"]),
            }
        )

    # Force a visible churn spike among accounts active before the spike month.
    eligible_idx = [
        idx
        for idx, row in enumerate(rows)
        if row["status"] == "active"
        and datetime.strptime(row["started_at"][:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC)
        < spike_start
    ]
    spike_n = int(round(len(eligible_idx) * 0.04 * churn_spike_multiplier))
    spike_n = max(spike_n, min(40, len(eligible_idx)))
    chosen = rng.choice(np.array(eligible_idx, dtype=np.int64), size=min(spike_n, len(eligible_idx)), replace=False)
    for idx in chosen:
        day = int(rng.integers(1, 28))
        ended = datetime(spike_year, spike_month, day, hour=int(rng.integers(0, 23)), tzinfo=UTC)
        rows[int(idx)]["status"] = "churned"
        rows[int(idx)]["ended_at"] = fmt_ts(ended)

    churned_in_spike = sum(
        1
        for row in rows
        if row["status"] == "churned"
        and row["ended_at"]
        and row["ended_at"][:7] == churn_spike_month
    )
    churned_other = sum(1 for row in rows if row["status"] == "churned") - churned_in_spike

    truth = {
        "churn_spike_month": churn_spike_month,
        "churned_in_spike_month": churned_in_spike,
        "churned_other_months": churned_other,
        "active_subscriptions": sum(1 for r in rows if r["status"] == "active"),
        "enterprise_subscriptions": sum(1 for r in rows if r["plan_id"] == 4),
        "total_mrr_active": round(sum(r["mrr"] for r in rows if r["status"] == "active"), 2),
    }
    return rows, truth


def _invoices(
    rng: np.random.Generator,
    subscriptions: list[dict[str, Any]],
    start,
    end,
    target_n: int,
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    invoice_id = 1
    for sub in subscriptions:
        if float(sub["mrr"]) <= 0:
            continue
        started = datetime.strptime(sub["started_at"][:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC)
        ended = (
            datetime.strptime(sub["ended_at"][:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC)
            if sub["ended_at"]
            else end
        )
        cursor = _add_months(started.replace(day=1), 1)
        while cursor < ended and invoice_id <= target_n * 2:
            status = "paid" if rng.random() > 0.04 else "failed"
            rows.append(
                {
                    "invoice_id": invoice_id,
                    "account_id": sub["account_id"],
                    "subscription_id": sub["subscription_id"],
                    "issued_at": fmt_ts(cursor + timedelta(hours=int(rng.integers(0, 48)))),
                    "amount": float(sub["mrr"]),
                    "status": status,
                }
            )
            invoice_id += 1
            cursor = _add_months(cursor, 1)
            if len(rows) >= target_n:
                return rows
    # Pad with extra paid invoices on random active subs if short
    while len(rows) < target_n:
        sub = subscriptions[int(rng.integers(0, len(subscriptions)))]
        if float(sub["mrr"]) <= 0:
            continue
        ts = random_timestamps(rng, 1, start, end)[0]
        rows.append(
            {
                "invoice_id": invoice_id,
                "account_id": sub["account_id"],
                "subscription_id": sub["subscription_id"],
                "issued_at": fmt_ts(ts),
                "amount": float(sub["mrr"]),
                "status": "paid",
            }
        )
        invoice_id += 1
    return rows[:target_n]


def _events(
    rng: np.random.Generator,
    accounts: list[dict[str, Any]],
    n: int,
    start,
    end,
) -> list[dict[str, Any]]:
    account_ids = np.array([a["account_id"] for a in accounts], dtype=np.int64)
    times = random_timestamps(rng, n, start, end)
    names = rng.choice(EVENT_NAMES, size=n)
    rows = []
    for i in range(n):
        props = {"source": "web" if rng.random() > 0.3 else "api"}
        rows.append(
            {
                "event_id": i + 1,
                "account_id": int(rng.choice(account_ids)),
                "event_name": names[i],
                "event_at": fmt_ts(times[i]),
                "properties": json.dumps(props, separators=(",", ":")),
            }
        )
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--variant", choices=["default", "v2"], default="default")
    parser.add_argument("--scale", choices=["dev", "full"], default="dev")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    variant_path = Path(__file__).parent / "variants" / f"{args.variant}.json"
    variant = load_json(variant_path)
    out_dir = args.out / variant["name"]
    manifest = generate(out_dir, variant, get_scale(args.scale)["saas"])
    print(f"Wrote {variant['name']} -> {out_dir} ({manifest['row_counts']})")


if __name__ == "__main__":
    main()
