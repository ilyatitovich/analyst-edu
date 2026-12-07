#!/usr/bin/env python3
"""Deterministic mobile-game dataset generator (installs, A/B, sessions, purchases)."""

from __future__ import annotations

import argparse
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
from lib.scale import MobileScale, get_scale  # noqa: E402

PLATFORMS = np.array(["ios", "android"])
COUNTRIES = np.array(["US", "GB", "DE", "BR", "IN", "JP", "KR", "MX", "FR", "CA"])
CAMPAIGNS = np.array(["organic", "ua_facebook", "ua_tiktok", "ua_google", "influencer", None])
PRODUCTS = np.array(
    [
        ("coin_pack_s", 0.99),
        ("coin_pack_m", 4.99),
        ("coin_pack_l", 9.99),
        ("remove_ads", 2.99),
        ("battle_pass", 7.99),
    ],
    dtype=object,
)


def generate(out_dir: Path, variant: dict[str, Any], scale: MobileScale) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"])
    end = parse_iso(variant["end"])

    n_installs = scale["installs"]
    installs = _installs(rng, n_installs, start, end)
    assignments, convert_flags, ab_truth = _assignments(rng, installs, effects)
    sessions = _sessions(rng, installs, scale["sessions"], start, end)
    purchases = _purchases(
        rng,
        installs,
        convert_flags,
        scale["purchases"],
        start,
        end,
    )

    write_csv(
        out_dir / "installs.csv",
        installs,
        ["install_id", "platform", "country", "installed_at", "campaign"],
    )
    write_csv(
        out_dir / "ab_assignments.csv",
        assignments,
        ["install_id", "experiment_id", "variant", "assigned_at"],
    )
    write_csv(
        out_dir / "sessions.csv",
        sessions,
        ["session_id", "install_id", "started_at", "duration_sec", "level_reached"],
    )
    write_csv(
        out_dir / "purchases.csv",
        purchases,
        ["purchase_id", "install_id", "purchased_at", "product_id", "amount_usd", "is_refunded"],
    )

    # Observed conversion = any non-refunded purchase after assignment
    observed = _observed_conversion(assignments, purchases)

    manifest = {
        "domain": "mobile_game",
        "variant": variant["name"],
        "seed": variant["seed"],
        "scale": scale,
        "effects": effects,
        "row_counts": {
            "installs": len(installs),
            "ab_assignments": len(assignments),
            "sessions": len(sessions),
            "purchases": len(purchases),
        },
        "truth": {**ab_truth, **observed},
    }
    write_json(out_dir / "manifest.json", manifest)
    return manifest


def _installs(rng: np.random.Generator, n: int, start, end) -> list[dict[str, Any]]:
    installed = random_timestamps(rng, n, start, end - timedelta(days=7))
    platforms = rng.choice(PLATFORMS, size=n, p=[0.45, 0.55])
    countries = rng.choice(COUNTRIES, size=n)
    campaigns = rng.choice(CAMPAIGNS, size=n, p=[0.4, 0.2, 0.15, 0.15, 0.05, 0.05])
    rows = []
    for i in range(n):
        rows.append(
            {
                "install_id": i + 1,
                "platform": platforms[i],
                "country": countries[i],
                "installed_at": fmt_ts(installed[i]),
                "campaign": campaigns[i],
            }
        )
    return rows


def _assignments(
    rng: np.random.Generator,
    installs: list[dict[str, Any]],
    effects: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[int, bool], dict[str, Any]]:
    experiment_id = str(effects["experiment_id"])
    treatment_share = float(effects["treatment_share"])
    control_rate = float(effects["control_convert_rate"])
    lift = float(effects["treatment_lift"])
    treatment_rate = control_rate * (1.0 + lift)

    n = len(installs)
    is_treatment = rng.random(n) < treatment_share
    convert_flags: dict[int, bool] = {}
    rows: list[dict[str, Any]] = []
    control_n = 0
    treatment_n = 0

    for i, install in enumerate(installs):
        variant = "treatment" if is_treatment[i] else "control"
        if variant == "treatment":
            treatment_n += 1
            will_convert = bool(rng.random() < treatment_rate)
        else:
            control_n += 1
            will_convert = bool(rng.random() < control_rate)
        convert_flags[int(install["install_id"])] = will_convert

        installed = datetime.strptime(install["installed_at"][:19], "%Y-%m-%d %H:%M:%S").replace(
            tzinfo=UTC
        )
        assigned_at = installed + timedelta(hours=int(rng.integers(0, 36)))
        rows.append(
            {
                "install_id": install["install_id"],
                "experiment_id": experiment_id,
                "variant": variant,
                "assigned_at": fmt_ts(assigned_at),
            }
        )

    truth = {
        "experiment_id": experiment_id,
        "control_n": control_n,
        "treatment_n": treatment_n,
        "treatment_share_target": treatment_share,
        "control_convert_rate_target": control_rate,
        "treatment_lift_target": lift,
        "srm_injected": bool(effects.get("srm", False)),
        "intended_converters": sum(1 for v in convert_flags.values() if v),
    }
    return rows, convert_flags, truth


def _sessions(
    rng: np.random.Generator,
    installs: list[dict[str, Any]],
    n: int,
    start,
    end,
) -> list[dict[str, Any]]:
    install_ids = np.array([i["install_id"] for i in installs], dtype=np.int64)
    started = random_timestamps(rng, n, start, end)
    rows = []
    for i in range(n):
        rows.append(
            {
                "session_id": i + 1,
                "install_id": int(rng.choice(install_ids)),
                "started_at": fmt_ts(started[i]),
                "duration_sec": int(rng.integers(20, 2400)),
                "level_reached": int(rng.integers(1, 80)),
            }
        )
    return rows


def _purchases(
    rng: np.random.Generator,
    installs: list[dict[str, Any]],
    convert_flags: dict[int, bool],
    target_n: int,
    start,
    end,
) -> list[dict[str, Any]]:
    converters = [iid for iid, flag in convert_flags.items() if flag]
    rows: list[dict[str, Any]] = []
    purchase_id = 1

    # Guaranteed first purchase for intended converters (keeps A/B lift measurable).
    for install_id in converters:
        product_id, amount = PRODUCTS[int(rng.integers(0, len(PRODUCTS)))]
        ts = random_timestamps(rng, 1, start, end)[0]
        rows.append(
            {
                "purchase_id": purchase_id,
                "install_id": install_id,
                "purchased_at": fmt_ts(ts),
                "product_id": product_id,
                "amount_usd": float(amount),
                # Keep first conversion purchases non-refunded so rates match targets.
                "is_refunded": False,
            }
        )
        purchase_id += 1
        if len(rows) >= target_n:
            return rows

    # Extra purchases are repeat buys from converters only.
    converter_ids = np.array(converters, dtype=np.int64) if converters else np.array(
        [i["install_id"] for i in installs], dtype=np.int64
    )
    while len(rows) < target_n:
        install_id = int(rng.choice(converter_ids))
        product_id, amount = PRODUCTS[int(rng.integers(0, len(PRODUCTS)))]
        ts = random_timestamps(rng, 1, start, end)[0]
        rows.append(
            {
                "purchase_id": purchase_id,
                "install_id": install_id,
                "purchased_at": fmt_ts(ts),
                "product_id": product_id,
                "amount_usd": float(amount),
                "is_refunded": bool(rng.random() < 0.03),
            }
        )
        purchase_id += 1

    return rows[:target_n]


def _observed_conversion(
    assignments: list[dict[str, Any]],
    purchases: list[dict[str, Any]],
) -> dict[str, Any]:
    buyers = {
        int(p["install_id"])
        for p in purchases
        if not (p["is_refunded"] is True or str(p["is_refunded"]).lower() == "true")
    }
    control = [a for a in assignments if a["variant"] == "control"]
    treatment = [a for a in assignments if a["variant"] == "treatment"]
    control_conv = sum(1 for a in control if int(a["install_id"]) in buyers)
    treatment_conv = sum(1 for a in treatment if int(a["install_id"]) in buyers)
    return {
        "control_converters": control_conv,
        "treatment_converters": treatment_conv,
        "control_conversion_rate": round(control_conv / max(1, len(control)), 6),
        "treatment_conversion_rate": round(treatment_conv / max(1, len(treatment)), 6),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--variant", choices=["default", "v2"], default="default")
    parser.add_argument("--scale", choices=["dev", "full"], default="dev")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    variant_path = Path(__file__).parent / "variants" / f"{args.variant}.json"
    variant = load_json(variant_path)
    out_dir = args.out / variant["name"]
    manifest = generate(out_dir, variant, get_scale(args.scale)["mobile_game"])
    print(f"Wrote {variant['name']} -> {out_dir} ({manifest['row_counts']})")


if __name__ == "__main__":
    main()
