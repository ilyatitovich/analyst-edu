#!/usr/bin/env python3
"""Deterministic marketing attribution dataset."""

from __future__ import annotations

import sys
from datetime import timedelta
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.dates import fmt_ts, parse_iso  # noqa: E402
from lib.io_util import write_csv, write_json  # noqa: E402

CHANNELS = np.array(["paid_search", "paid_social", "email", "affiliate", "organic", "display"])
OBJECTIVES = np.array(["acquisition", "retention", "brand"])
EVENTS = np.array(["impression", "click", "visit", "add_to_cart"])


def generate(out_dir: Path, variant: dict[str, Any], scale: dict[str, int]) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"]).date()
    end = parse_iso(variant["end"]).date()
    n_campaigns = int(scale.get("campaigns", 40))
    n_spend_days = (end - start).days + 1
    n_users = int(scale.get("users", 3000))
    n_touchpoints = int(scale.get("touchpoints", 25_000))
    n_conversions = int(scale.get("conversions", 2_000))

    campaigns = []
    for i in range(1, n_campaigns + 1):
        channel = str(CHANNELS[rng.integers(0, len(CHANNELS))])
        c_start = start + timedelta(days=int(rng.integers(0, max(1, n_spend_days // 3))))
        campaigns.append(
            {
                "campaign_id": i,
                "name": f"Campaign {i}",
                "channel": channel,
                "start_date": c_start.isoformat(),
                "end_date": (c_start + timedelta(days=int(rng.integers(14, 120)))).isoformat(),
                "objective": str(OBJECTIVES[rng.integers(0, len(OBJECTIVES))]),
            }
        )

    spend_rows = []
    sid = 1
    for day_offset in range(0, n_spend_days, max(1, n_spend_days // 180)):
        day = start + timedelta(days=day_offset)
        for camp in campaigns:
            base = float(rng.uniform(50, 800))
            if camp["channel"] == "paid_search":
                # Saturation: diminishing returns injected for analysis tasks.
                base *= 1.0 + float(effects["paid_search_saturation"])
            impressions = int(base * rng.uniform(8, 20))
            ctr = 0.02 * (1.0 + float(effects["incrementality_lift"]) if camp["channel"] == "paid_social" else 1.0)
            clicks = int(impressions * ctr * rng.uniform(0.7, 1.3))
            spend_rows.append(
                {
                    "spend_id": sid,
                    "campaign_id": camp["campaign_id"],
                    "spend_date": day.isoformat(),
                    "channel": camp["channel"],
                    "spend_usd": round(base, 2),
                    "impressions": impressions,
                    "clicks": max(clicks, 0),
                }
            )
            sid += 1

    touchpoints = []
    for i in range(1, n_touchpoints + 1):
        user_id = int(rng.integers(1, n_users + 1))
        camp = campaigns[int(rng.integers(0, len(campaigns)))]
        ts = parse_iso(variant["start"]) + timedelta(
            days=float(rng.uniform(0, n_spend_days)),
            hours=float(rng.uniform(0, 24)),
        )
        channel = camp["channel"]
        if rng.random() < float(effects["organic_share"]):
            channel = "organic"
        touchpoints.append(
            {
                "touchpoint_id": i,
                "user_id": user_id,
                "campaign_id": None if channel == "organic" else camp["campaign_id"],
                "channel": channel,
                "touched_at": fmt_ts(ts),
                "event_type": str(EVENTS[rng.integers(0, len(EVENTS))]),
            }
        )

    conversions = []
    for i in range(1, n_conversions + 1):
        user_id = int(rng.integers(1, n_users + 1))
        camp = campaigns[int(rng.integers(0, len(campaigns)))]
        ts = parse_iso(variant["start"]) + timedelta(
            days=float(rng.uniform(7, n_spend_days)),
            hours=float(rng.uniform(0, 24)),
        )
        revenue = float(rng.lognormal(3.2, 0.6))
        if camp["channel"] == "paid_social":
            revenue *= 1.0 + float(effects["incrementality_lift"])
        conversions.append(
            {
                "conversion_id": i,
                "user_id": user_id,
                "converted_at": fmt_ts(ts),
                "revenue_usd": round(revenue, 2),
                "attribution_campaign_id": camp["campaign_id"],
            }
        )

    out_dir.mkdir(parents=True, exist_ok=True)
    write_csv(
        out_dir / "campaigns.csv",
        campaigns,
        ["campaign_id", "name", "channel", "start_date", "end_date", "objective"],
    )
    write_csv(
        out_dir / "ad_spend.csv",
        spend_rows,
        [
            "spend_id",
            "campaign_id",
            "spend_date",
            "channel",
            "spend_usd",
            "impressions",
            "clicks",
        ],
    )
    write_csv(
        out_dir / "touchpoints.csv",
        touchpoints,
        [
            "touchpoint_id",
            "user_id",
            "campaign_id",
            "channel",
            "touched_at",
            "event_type",
        ],
    )
    write_csv(
        out_dir / "conversions.csv",
        conversions,
        [
            "conversion_id",
            "user_id",
            "converted_at",
            "revenue_usd",
            "attribution_campaign_id",
        ],
    )
    manifest = {
        "variant": variant["name"],
        "domain": "marketing",
        "row_counts": {
            "campaigns": len(campaigns),
            "ad_spend": len(spend_rows),
            "touchpoints": len(touchpoints),
            "conversions": len(conversions),
        },
        "effects": effects,
    }
    write_json(out_dir / "manifest.json", manifest)
    return manifest
