#!/usr/bin/env python3
"""Deterministic ecommerce dataset generator (users, items, orders, sessions)."""

from __future__ import annotations

import argparse
import sys
from datetime import timedelta
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.dates import fmt_ts, parse_iso, random_timestamps  # noqa: E402
from lib.io_util import load_json, write_csv, write_json  # noqa: E402
from lib.scale import EcommerceScale, get_scale  # noqa: E402

COUNTRIES = np.array(["US", "GB", "DE", "FR", "BR", "IN", "JP", "CA", "AU", "ES"])
CHANNELS = np.array(["organic", "paid_search", "paid_social", "email", "referral", "affiliate"])
CATEGORIES = np.array(["Electronics", "Home", "Fashion", "Sports", "Beauty", "Grocery"])
DEVICES = np.array(["desktop", "mobile", "tablet"])
LANDING = np.array(["/", "/sale", "/category/electronics", "/category/fashion", "/search", None])
STATUSES = ("completed", "cancelled", "refunded")


def generate(out_dir: Path, variant: dict[str, Any], scale: EcommerceScale) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"])
    end = parse_iso(variant["end"])

    users = _users(rng, scale["users"], start, end)
    items = _items(rng, scale["items"], float(effects["electronics_price_bias"]))
    orders, order_items, order_stats = _orders(
        rng,
        users,
        items,
        scale["orders"],
        start,
        end,
        float(effects["q4_order_uplift"]),
        float(effects["cancel_rate"]),
        float(effects["refund_rate"]),
    )
    sessions = _sessions(rng, users, scale["sessions"], start, end)

    write_csv(
        out_dir / "users.csv",
        users,
        ["user_id", "email", "country", "signup_at", "acquisition_channel"],
    )
    write_csv(
        out_dir / "items.csv",
        items,
        ["item_id", "name", "category", "price", "is_active"],
    )
    write_csv(
        out_dir / "orders.csv",
        orders,
        ["order_id", "user_id", "status", "ordered_at", "currency"],
    )
    write_csv(
        out_dir / "order_items.csv",
        order_items,
        ["order_id", "item_id", "quantity", "unit_price"],
    )
    write_csv(
        out_dir / "sessions.csv",
        sessions,
        ["session_id", "user_id", "started_at", "ended_at", "device", "landing_page"],
    )

    manifest = {
        "domain": "ecommerce",
        "variant": variant["name"],
        "seed": variant["seed"],
        "scale": scale,
        "effects": effects,
        "row_counts": {
            "users": len(users),
            "items": len(items),
            "orders": len(orders),
            "order_items": len(order_items),
            "sessions": len(sessions),
        },
        "truth": order_stats,
    }
    write_json(out_dir / "manifest.json", manifest)
    return manifest


def _users(rng: np.random.Generator, n: int, start, end) -> list[dict[str, Any]]:
    signup_at = random_timestamps(rng, n, start, end - timedelta(days=1))
    countries = rng.choice(COUNTRIES, size=n, p=[0.35, 0.1, 0.08, 0.07, 0.08, 0.1, 0.07, 0.05, 0.05, 0.05])
    channels = rng.choice(CHANNELS, size=n)
    rows = []
    for i in range(n):
        user_id = i + 1
        rows.append(
            {
                "user_id": user_id,
                "email": f"user{user_id}@example.com",
                "country": countries[i],
                "signup_at": fmt_ts(signup_at[i]),
                "acquisition_channel": channels[i],
            }
        )
    return rows


def _items(rng: np.random.Generator, n: int, electronics_bias: float) -> list[dict[str, Any]]:
    categories = rng.choice(CATEGORIES, size=n)
    base_prices = rng.lognormal(mean=3.2, sigma=0.7, size=n)
    rows = []
    for i in range(n):
        price = float(base_prices[i])
        if categories[i] == "Electronics":
            price *= electronics_bias
        rows.append(
            {
                "item_id": i + 1,
                "name": f"Item {i + 1}",
                "category": categories[i],
                "price": round(max(1.0, price), 2),
                "is_active": bool(rng.random() > 0.05),
            }
        )
    return rows


def _orders(
    rng: np.random.Generator,
    users: list[dict[str, Any]],
    items: list[dict[str, Any]],
    n_orders: int,
    start,
    end,
    q4_uplift: float,
    cancel_rate: float,
    refund_rate: float,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    user_ids = np.array([u["user_id"] for u in users], dtype=np.int64)
    active_items = [it for it in items if it["is_active"]] or items
    item_ids = np.array([it["item_id"] for it in active_items], dtype=np.int64)
    item_price = {it["item_id"]: float(it["price"]) for it in items}
    item_category = {it["item_id"]: it["category"] for it in items}

    # Oversample candidate times, then keep with Q4 uplift probability.
    candidates = int(n_orders * (1.0 + q4_uplift) * 1.35)
    stamps = random_timestamps(rng, candidates, start, end)
    kept_times = []
    for ts in stamps:
        month = ts.month
        keep_p = 1.0
        if month in (10, 11, 12):
            keep_p = 1.0 + q4_uplift
        # Normalize so expected count ~ n_orders
        keep_p = keep_p / (1.0 + q4_uplift * 0.25)
        if rng.random() < min(1.0, keep_p * (n_orders / candidates) * 1.15):
            kept_times.append(ts)
        if len(kept_times) >= n_orders:
            break
    while len(kept_times) < n_orders:
        kept_times.extend(random_timestamps(rng, n_orders - len(kept_times), start, end))
    kept_times = kept_times[:n_orders]

    status_roll = rng.random(n_orders)
    orders: list[dict[str, Any]] = []
    order_items: list[dict[str, Any]] = []
    completed_2025_revenue = 0.0
    electronics_2025_revenue = 0.0
    q4_2025_orders = 0
    non_q4_2025_orders = 0

    for i, ordered_at in enumerate(kept_times):
        order_id = i + 1
        if status_roll[i] < cancel_rate:
            status = "cancelled"
        elif status_roll[i] < cancel_rate + refund_rate:
            status = "refunded"
        else:
            status = "completed"

        user_id = int(rng.choice(user_ids))
        orders.append(
            {
                "order_id": order_id,
                "user_id": user_id,
                "status": status,
                "ordered_at": fmt_ts(ordered_at),
                "currency": "USD",
            }
        )

        n_lines = int(rng.integers(1, 5))
        chosen = rng.choice(item_ids, size=n_lines, replace=False)
        line_rev = 0.0
        elec_rev = 0.0
        for item_id in chosen:
            qty = int(rng.integers(1, 4))
            unit = item_price[int(item_id)]
            order_items.append(
                {
                    "order_id": order_id,
                    "item_id": int(item_id),
                    "quantity": qty,
                    "unit_price": unit,
                }
            )
            if status == "completed":
                line_rev += qty * unit
                if item_category[int(item_id)] == "Electronics":
                    elec_rev += qty * unit

        if status == "completed" and ordered_at.year == 2025:
            completed_2025_revenue += line_rev
            electronics_2025_revenue += elec_rev
            if ordered_at.month in (10, 11, 12):
                q4_2025_orders += 1
            else:
                non_q4_2025_orders += 1

    truth = {
        "completed_revenue_2025": round(completed_2025_revenue, 2),
        "electronics_revenue_2025": round(electronics_2025_revenue, 2),
        "q4_2025_completed_orders": q4_2025_orders,
        "non_q4_2025_completed_orders": non_q4_2025_orders,
        "status_mix": {
            status: sum(1 for o in orders if o["status"] == status) for status in STATUSES
        },
    }
    return orders, order_items, truth


def _sessions(
    rng: np.random.Generator,
    users: list[dict[str, Any]],
    n: int,
    start,
    end,
) -> list[dict[str, Any]]:
    user_ids = np.array([u["user_id"] for u in users], dtype=np.int64)
    started = random_timestamps(rng, n, start, end)
    devices = rng.choice(DEVICES, size=n, p=[0.42, 0.5, 0.08])
    landings = rng.choice(LANDING, size=n)
    rows = []
    for i in range(n):
        duration = int(rng.integers(30, 1800))
        ended = started[i] + timedelta(seconds=duration)
        # ~3% abandoned sessions with null end
        ended_at = None if rng.random() < 0.03 else fmt_ts(ended)
        rows.append(
            {
                "session_id": i + 1,
                "user_id": int(rng.choice(user_ids)),
                "started_at": fmt_ts(started[i]),
                "ended_at": ended_at,
                "device": devices[i],
                "landing_page": landings[i],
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
    manifest = generate(out_dir, variant, get_scale(args.scale)["ecommerce"])
    print(f"Wrote {variant['name']} -> {out_dir} ({manifest['row_counts']})")


if __name__ == "__main__":
    main()
