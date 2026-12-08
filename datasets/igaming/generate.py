#!/usr/bin/env python3
"""Deterministic iGaming dataset (players, deposits, A/B, bets, bonuses)."""

from __future__ import annotations

import sys
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.dates import fmt_ts, parse_iso, random_timestamps  # noqa: E402
from lib.io_util import write_csv, write_json  # noqa: E402

COUNTRIES = np.array(["MT", "GB", "SE", "DE", "BR", "CA", "JP", "AU", "NL", "IE"])
CHANNELS = np.array(["organic", "affiliate", "paid_search", "paid_social", "crm"])
JURISDICTIONS = np.array(["MT", "UK", "SE", "Curacao"])
PRODUCTS = np.array(["casino", "sports"])
BONUS_TYPES = np.array(["welcome", "reload", "cashback", "free_bet"])
DEPOSIT_STATUSES = np.array(["completed", "voided", "chargeback"])


def generate(out_dir: Path, variant: dict[str, Any], scale: dict[str, int]) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"])
    end = parse_iso(variant["end"])

    n_players = int(scale.get("players", 4_000))
    n_deposits = int(scale.get("deposits", 8_000))
    n_bets = int(scale.get("bets", 40_000))
    n_bonuses = int(scale.get("bonuses", 5_000))

    house_edge = float(effects["house_edge"])
    bonus_cost_share = float(effects["bonus_cost_share"])
    ftd_rate = float(effects["ftd_rate"])
    self_excl = float(effects["self_exclusion_rate"])
    experiment_id = str(effects.get("experiment_id", "welcome_bonus_v2"))
    treatment_share = float(effects.get("treatment_share", 0.5))
    control_repeat = float(effects.get("control_repeat_rate", 0.3))
    treatment_lift = float(effects.get("treatment_lift", 0.15))
    treatment_repeat = control_repeat * (1.0 + treatment_lift)

    registered = random_timestamps(rng, n_players, start, end - timedelta(days=14))
    players: list[dict[str, Any]] = []
    for i in range(1, n_players + 1):
        country = str(COUNTRIES[rng.integers(0, len(COUNTRIES))])
        jurisdiction = str(JURISDICTIONS[rng.integers(0, len(JURISDICTIONS))])
        if country == "GB" and rng.random() < 0.7:
            jurisdiction = "UK"
        players.append(
            {
                "player_id": i,
                "registered_at": fmt_ts(registered[i - 1]),
                "country": country,
                "channel": str(CHANNELS[rng.integers(0, len(CHANNELS))]),
                "jurisdiction": jurisdiction,
                "is_self_excluded": bool(rng.random() < self_excl),
            }
        )

    eligible = [p for p in players if not p["is_self_excluded"]]
    n_ftd = min(len(eligible), max(1, int(round(n_players * ftd_rate))))
    ftd_ids = set(
        int(x)
        for x in rng.choice(
            np.array([p["player_id"] for p in eligible], dtype=np.int64),
            size=n_ftd,
            replace=False,
        )
    )

    deposits: list[dict[str, Any]] = []
    dep_id = 1
    ftd_deposit_at: dict[int, datetime] = {}
    for pid in sorted(ftd_ids):
        player = players[pid - 1]
        reg = parse_iso(player["registered_at"])
        deposited_at = reg + timedelta(hours=float(rng.uniform(1, 72)))
        if deposited_at > end:
            deposited_at = end - timedelta(hours=1)
        ftd_deposit_at[pid] = deposited_at
        deposits.append(
            {
                "deposit_id": dep_id,
                "player_id": pid,
                "deposited_at": fmt_ts(deposited_at),
                "amount_usd": round(float(rng.lognormal(3.5, 0.7)), 2),
                "status": "completed",
                "is_first_deposit": True,
            }
        )
        dep_id += 1

    # Assign FTD players to welcome-bonus experiment; inject repeat depositors.
    assignments: list[dict[str, Any]] = []
    repeat_flags: dict[int, bool] = {}
    control_n = 0
    treatment_n = 0
    ftd_list = sorted(ftd_ids)
    is_treatment = rng.random(len(ftd_list)) < treatment_share
    for i, pid in enumerate(ftd_list):
        variant_name = "treatment" if is_treatment[i] else "control"
        if variant_name == "treatment":
            treatment_n += 1
            will_repeat = bool(rng.random() < treatment_repeat)
        else:
            control_n += 1
            will_repeat = bool(rng.random() < control_repeat)
        repeat_flags[pid] = will_repeat
        assigned_at = ftd_deposit_at[pid] + timedelta(minutes=int(rng.integers(5, 180)))
        if assigned_at > end:
            assigned_at = end - timedelta(minutes=5)
        assignments.append(
            {
                "player_id": pid,
                "experiment_id": experiment_id,
                "variant": variant_name,
                "assigned_at": fmt_ts(assigned_at),
            }
        )

    # Guaranteed second completed deposit for intended repeaters (after assignment).
    for pid, will_repeat in repeat_flags.items():
        if not will_repeat:
            continue
        assigned = parse_iso(next(a["assigned_at"] for a in assignments if a["player_id"] == pid))
        second_at = assigned + timedelta(days=float(rng.uniform(1, 21)))
        if second_at > end:
            second_at = end - timedelta(hours=2)
        deposits.append(
            {
                "deposit_id": dep_id,
                "player_id": pid,
                "deposited_at": fmt_ts(second_at),
                "amount_usd": round(float(rng.lognormal(3.4, 0.6)), 2),
                "status": "completed",
                "is_first_deposit": False,
            }
        )
        dep_id += 1

    while len(deposits) < n_deposits:
        player = players[int(rng.integers(0, n_players))]
        pid = int(player["player_id"])
        reg = parse_iso(player["registered_at"])
        deposited_at = reg + timedelta(days=float(rng.uniform(0, max(1, (end - reg).days))))
        if deposited_at > end:
            continue
        status = str(rng.choice(DEPOSIT_STATUSES, p=[0.92, 0.05, 0.03]))
        deposits.append(
            {
                "deposit_id": dep_id,
                "player_id": pid,
                "deposited_at": fmt_ts(deposited_at),
                "amount_usd": round(float(rng.lognormal(3.2, 0.8)), 2),
                "status": status,
                "is_first_deposit": False,
            }
        )
        dep_id += 1

    bets: list[dict[str, Any]] = []
    for i in range(1, n_bets + 1):
        player = players[int(rng.integers(0, n_players))]
        if player["is_self_excluded"] and rng.random() < 0.9:
            player = players[int(rng.integers(0, n_players))]
        reg = parse_iso(player["registered_at"])
        placed_at = reg + timedelta(days=float(rng.uniform(0, max(1, (end - reg).days))))
        if placed_at > end:
            placed_at = end - timedelta(minutes=30)
        stake = float(rng.lognormal(2.8, 0.9))
        if rng.random() < 0.42:
            win_ratio = float(rng.uniform(1.05, 2.4))
        else:
            win_ratio = float(rng.uniform(0.0, 0.85))
        target = 1.0 - house_edge
        win_ratio *= target / 0.95
        winnings = max(0.0, stake * win_ratio)
        product = str(PRODUCTS[rng.integers(0, len(PRODUCTS))])
        if product == "sports":
            winnings *= 0.99
        bets.append(
            {
                "bet_id": i,
                "player_id": int(player["player_id"]),
                "placed_at": fmt_ts(placed_at),
                "product": product,
                "stake_usd": round(stake, 2),
                "winnings_usd": round(winnings, 2),
                "jurisdiction": player["jurisdiction"],
            }
        )

    bonuses: list[dict[str, Any]] = []
    approx_ggr = sum(b["stake_usd"] - b["winnings_usd"] for b in bets)
    target_bonus = max(0.0, approx_ggr * bonus_cost_share)
    cost_left = target_bonus
    bonus_id = 1
    while bonus_id <= n_bonuses and cost_left > 0:
        player = players[int(rng.integers(0, n_players))]
        if player["is_self_excluded"]:
            continue
        reg = parse_iso(player["registered_at"])
        granted_at = reg + timedelta(days=float(rng.uniform(0, max(1, (end - reg).days))))
        if granted_at > end:
            continue
        chunk = min(cost_left, float(rng.lognormal(2.5, 0.7)))
        bonuses.append(
            {
                "bonus_id": bonus_id,
                "player_id": int(player["player_id"]),
                "granted_at": fmt_ts(granted_at),
                "bonus_type": str(BONUS_TYPES[rng.integers(0, len(BONUS_TYPES))]),
                "bonus_cost_usd": round(chunk, 2),
            }
        )
        cost_left -= chunk
        bonus_id += 1

    out_dir.mkdir(parents=True, exist_ok=True)
    write_csv(
        out_dir / "players.csv",
        players,
        [
            "player_id",
            "registered_at",
            "country",
            "channel",
            "jurisdiction",
            "is_self_excluded",
        ],
    )
    write_csv(
        out_dir / "deposits.csv",
        deposits,
        [
            "deposit_id",
            "player_id",
            "deposited_at",
            "amount_usd",
            "status",
            "is_first_deposit",
        ],
    )
    write_csv(
        out_dir / "ab_assignments.csv",
        assignments,
        ["player_id", "experiment_id", "variant", "assigned_at"],
    )
    write_csv(
        out_dir / "bets.csv",
        bets,
        [
            "bet_id",
            "player_id",
            "placed_at",
            "product",
            "stake_usd",
            "winnings_usd",
            "jurisdiction",
        ],
    )
    write_csv(
        out_dir / "bonuses.csv",
        bonuses,
        ["bonus_id", "player_id", "granted_at", "bonus_type", "bonus_cost_usd"],
    )

    ggr = sum(b["stake_usd"] - b["winnings_usd"] for b in bets)
    bonus_cost = sum(b["bonus_cost_usd"] for b in bonuses)
    ftd_count = sum(
        1 for d in deposits if d["is_first_deposit"] and d["status"] == "completed"
    )

    # Observed repeat deposit after assignment (A/B outcome).
    assign_at = {a["player_id"]: parse_iso(a["assigned_at"]) for a in assignments}
    variant_of = {a["player_id"]: a["variant"] for a in assignments}
    repeaters = set()
    for d in deposits:
        if d["status"] != "completed" or d["is_first_deposit"]:
            continue
        pid = int(d["player_id"])
        if pid in assign_at and parse_iso(d["deposited_at"]) > assign_at[pid]:
            repeaters.add(pid)

    control_assigned = sum(1 for v in variant_of.values() if v == "control")
    treatment_assigned = sum(1 for v in variant_of.values() if v == "treatment")
    control_repeaters = sum(1 for pid, v in variant_of.items() if v == "control" and pid in repeaters)
    treatment_repeaters = sum(
        1 for pid, v in variant_of.items() if v == "treatment" and pid in repeaters
    )

    manifest = {
        "domain": "igaming",
        "variant": variant["name"],
        "seed": variant["seed"],
        "scale": scale,
        "effects": effects,
        "row_counts": {
            "players": len(players),
            "deposits": len(deposits),
            "ab_assignments": len(assignments),
            "bets": len(bets),
            "bonuses": len(bonuses),
        },
        "truth": {
            "ggr": round(ggr, 2),
            "ngr": round(ggr - bonus_cost, 2),
            "ftd_count": ftd_count,
            "bonus_cost": round(bonus_cost, 2),
            "experiment_id": experiment_id,
            "control_n": control_n,
            "treatment_n": treatment_n,
            "control_assigned": control_assigned,
            "treatment_assigned": treatment_assigned,
            "control_repeaters": control_repeaters,
            "treatment_repeaters": treatment_repeaters,
            "srm_injected": bool(effects.get("srm", False)),
        },
    }
    write_json(out_dir / "manifest.json", manifest)
    return manifest
