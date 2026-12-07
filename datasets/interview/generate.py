#!/usr/bin/env python3
"""Deterministic interview dataset (employees, sales, logins, events, …)."""

from __future__ import annotations

import argparse
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.dates import UTC, fmt_ts, parse_iso  # noqa: E402
from lib.io_util import load_json, write_csv, write_json  # noqa: E402
from lib.scale import InterviewScale, get_scale  # noqa: E402

DEPT_NAMES = [
    "Engineering",
    "Sales",
    "Marketing",
    "HR",
    "Finance",
    "Support",
    "Legal",
    "Ops",
]
COUNTRIES = np.array(["US", "GB", "DE", "FR", "NL", "CA", "AU", "IN", "BR", "JP"])
CATEGORIES = np.array(["electronics", "apparel", "home", "grocery", "sports"])
EVENT_NAMES = np.array(["view", "click", "add_to_cart", "purchase", "logout"])
SUBJECTS = np.array(["math", "physics", "english", "history", "biology"])
FIRST = np.array(
    [
        "Ada",
        "Ben",
        "Cara",
        "Dan",
        "Eve",
        "Finn",
        "Gia",
        "Hugo",
        "Ivy",
        "Jon",
        "Kim",
        "Leo",
        "Mia",
        "Ned",
        "Ora",
        "Pia",
        "Quin",
        "Raj",
        "Sam",
        "Tess",
    ]
)
LAST = np.array(
    [
        "Lee",
        "Ng",
        "Patel",
        "Smith",
        "Garcia",
        "Kim",
        "Brown",
        "Chen",
        "Davis",
        "Lopez",
    ]
)


def generate(out_dir: Path, variant: dict[str, Any], scale: InterviewScale) -> dict[str, Any]:
    rng = np.random.default_rng(int(variant["seed"]))
    effects = variant["effects"]
    start = parse_iso(variant["start"]).date()
    end = parse_iso(variant["end"]).date()

    departments = _departments(effects.get("empty_dept", True))
    employees = _employees(rng, scale["employees"], departments, start, effects)
    salary_history = _salary_history(rng, employees, start, end, effects)
    logins = _logins(rng, employees, scale["logins"], start, end)
    transactions = _transactions(rng, employees, scale["transactions"], start, end)
    customers = _customers(rng, scale["customers"])
    products = _products(rng, scale["products"])
    sales = _sales(rng, customers, products, scale["sales"], start, end)
    scores = _scores(rng, scale["scores"])
    follows = _follows(rng, scale["follows"])
    events = _events(rng, scale["events"], start, end)

    write_csv(out_dir / "departments.csv", departments, ["dept_id", "dept_name"])
    write_csv(
        out_dir / "employees.csv",
        employees,
        ["emp_id", "name", "dept_id", "manager_id", "salary", "hire_date"],
    )
    write_csv(
        out_dir / "salary_history.csv",
        salary_history,
        ["emp_id", "salary", "valid_from", "valid_to"],
    )
    write_csv(out_dir / "logins.csv", logins, ["login_id", "emp_id", "login_date"])
    write_csv(
        out_dir / "transactions.csv",
        transactions,
        ["txn_id", "emp_id", "amount", "txn_date"],
    )
    write_csv(out_dir / "customers.csv", customers, ["customer_id", "name", "country"])
    write_csv(
        out_dir / "products.csv",
        products,
        ["product_id", "name", "category", "price"],
    )
    write_csv(
        out_dir / "sales.csv",
        sales,
        ["sale_id", "customer_id", "product_id", "quantity", "sold_at"],
    )
    write_csv(out_dir / "scores.csv", scores, ["student_id", "subject", "score"])
    write_csv(out_dir / "follows.csv", follows, ["follower_id", "followee_id"])
    write_csv(
        out_dir / "events.csv",
        events,
        ["event_id", "user_id", "event_name", "event_at"],
    )

    return {
        "domain": "interview",
        "variant": variant["name"],
        "seed": variant["seed"],
        "scale": scale,
        "effects": effects,
        "row_counts": {
            "departments": len(departments),
            "employees": len(employees),
            "salary_history": len(salary_history),
            "logins": len(logins),
            "transactions": len(transactions),
            "customers": len(customers),
            "products": len(products),
            "sales": len(sales),
            "scores": len(scores),
            "follows": len(follows),
            "events": len(events),
        },
    }


def _departments(empty_dept: bool) -> list[dict[str, Any]]:
    rows = [
        {"dept_id": i + 1, "dept_name": name}
        for i, name in enumerate(DEPT_NAMES)
    ]
    if empty_dept:
        rows.append({"dept_id": len(rows) + 1, "dept_name": "Ghost Dept"})
    return rows


def _employees(
    rng: np.random.Generator,
    n: int,
    departments: list[dict[str, Any]],
    start: date,
    effects: dict[str, Any],
) -> list[dict[str, Any]]:
    active_dept_ids = [d["dept_id"] for d in departments if d["dept_name"] != "Ghost Dept"]
    null_rate = float(effects.get("null_salary_rate", 0.04))
    rows: list[dict[str, Any]] = []

    # CEO / roots with NULL manager.
    for i in range(1, min(4, n) + 1):
        rows.append(
            {
                "emp_id": i,
                "name": f"{rng.choice(FIRST)} {rng.choice(LAST)}",
                "dept_id": int(rng.choice(active_dept_ids)),
                "manager_id": None,
                "salary": float(rng.integers(140_000, 220_000)),
                "hire_date": (start + timedelta(days=int(rng.integers(0, 60)))).isoformat(),
            }
        )

    for emp_id in range(len(rows) + 1, n + 1):
        manager_id = int(rng.integers(1, max(2, emp_id)))
        salary: float | None = float(rng.integers(40_000, 160_000))
        if rng.random() < null_rate:
            salary = None
        rows.append(
            {
                "emp_id": emp_id,
                "name": f"{rng.choice(FIRST)} {rng.choice(LAST)}",
                "dept_id": int(rng.choice(active_dept_ids)),
                "manager_id": manager_id,
                "salary": salary,
                "hire_date": (start + timedelta(days=int(rng.integers(0, 400)))).isoformat(),
            }
        )

    if effects.get("salary_ties", True) and len(rows) >= 10:
        # Force a few salary ties within the same department for ranking problems.
        base = float(rows[5]["salary"] or 90_000)
        for idx in (5, 6, 7):
            rows[idx]["salary"] = base
            rows[idx]["dept_id"] = rows[5]["dept_id"]

    return rows


def _salary_history(
    rng: np.random.Generator,
    employees: list[dict[str, Any]],
    start: date,
    end: date,
    effects: dict[str, Any],
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    overlap_rate = float(effects.get("overlap_rate", 0.08))
    for emp in employees:
        if emp["salary"] is None:
            continue
        cursor = start + timedelta(days=int(rng.integers(0, 90)))
        salary = float(emp["salary"]) * 0.85
        while cursor < end:
            span = int(rng.integers(90, 280))
            valid_to = cursor + timedelta(days=span)
            if valid_to >= end or rng.random() < 0.25:
                valid_to_val: str | None = None
                rows.append(
                    {
                        "emp_id": emp["emp_id"],
                        "salary": round(salary, 2),
                        "valid_from": cursor.isoformat(),
                        "valid_to": valid_to_val,
                    }
                )
                break
            to_date = valid_to
            if rng.random() < overlap_rate:
                to_date = valid_to + timedelta(days=int(rng.integers(5, 40)))
            rows.append(
                {
                    "emp_id": emp["emp_id"],
                    "salary": round(salary, 2),
                    "valid_from": cursor.isoformat(),
                    "valid_to": to_date.isoformat(),
                }
            )
            cursor = valid_to + timedelta(days=1)
            salary *= float(rng.uniform(1.02, 1.12))
    return rows


def _logins(
    rng: np.random.Generator,
    employees: list[dict[str, Any]],
    n: int,
    start: date,
    end: date,
) -> list[dict[str, Any]]:
    span = max(1, (end - start).days)
    emp_ids = [e["emp_id"] for e in employees]
    rows: list[dict[str, Any]] = []
    login_id = 1

    # Inject consecutive-day streaks for a subset of employees.
    streak_emps = emp_ids[: max(1, len(emp_ids) // 10)]
    for emp_id in streak_emps:
        day0 = start + timedelta(days=int(rng.integers(0, span // 2)))
        for offset in range(int(rng.integers(3, 8))):
            rows.append(
                {
                    "login_id": login_id,
                    "emp_id": emp_id,
                    "login_date": (day0 + timedelta(days=offset)).isoformat(),
                }
            )
            login_id += 1

    while len(rows) < n:
        emp_id = int(rng.choice(emp_ids))
        day = start + timedelta(days=int(rng.integers(0, span)))
        rows.append(
            {
                "login_id": login_id,
                "emp_id": emp_id,
                "login_date": day.isoformat(),
            }
        )
        login_id += 1
    return rows[:n]


def _transactions(
    rng: np.random.Generator,
    employees: list[dict[str, Any]],
    n: int,
    start: date,
    end: date,
) -> list[dict[str, Any]]:
    span = max(1, (end - start).days)
    emp_ids = [e["emp_id"] for e in employees]
    rows = []
    for txn_id in range(1, n + 1):
        rows.append(
            {
                "txn_id": txn_id,
                "emp_id": int(rng.choice(emp_ids)),
                "amount": round(float(rng.uniform(5, 500)), 2),
                "txn_date": (start + timedelta(days=int(rng.integers(0, span)))).isoformat(),
            }
        )
    return rows


def _customers(rng: np.random.Generator, n: int) -> list[dict[str, Any]]:
    return [
        {
            "customer_id": i,
            "name": f"{rng.choice(FIRST)} {rng.choice(LAST)}",
            "country": str(rng.choice(COUNTRIES)),
        }
        for i in range(1, n + 1)
    ]


def _products(rng: np.random.Generator, n: int) -> list[dict[str, Any]]:
    return [
        {
            "product_id": i,
            "name": f"Product {i}",
            "category": str(rng.choice(CATEGORIES)),
            "price": round(float(rng.uniform(5, 400)), 2),
        }
        for i in range(1, n + 1)
    ]


def _sales(
    rng: np.random.Generator,
    customers: list[dict[str, Any]],
    products: list[dict[str, Any]],
    n: int,
    start: date,
    end: date,
) -> list[dict[str, Any]]:
    span = max(1, (end - start).days)
    cust_ids = [c["customer_id"] for c in customers]
    prod_ids = [p["product_id"] for p in products]
    # Leave ~10% of customers without sales for anti-join problems.
    buyers = cust_ids[: max(1, int(len(cust_ids) * 0.9))]
    rows = []
    for sale_id in range(1, n + 1):
        rows.append(
            {
                "sale_id": sale_id,
                "customer_id": int(rng.choice(buyers)),
                "product_id": int(rng.choice(prod_ids)),
                "quantity": int(rng.integers(1, 6)),
                "sold_at": (start + timedelta(days=int(rng.integers(0, span)))).isoformat(),
            }
        )
    return rows


def _scores(rng: np.random.Generator, n_students: int) -> list[dict[str, Any]]:
    rows = []
    for student_id in range(1, n_students + 1):
        for subject in SUBJECTS:
            if rng.random() < 0.15:
                continue
            rows.append(
                {
                    "student_id": student_id,
                    "subject": str(subject),
                    "score": int(rng.integers(40, 101)),
                }
            )
    return rows


def _follows(rng: np.random.Generator, n: int) -> list[dict[str, Any]]:
    seen: set[tuple[int, int]] = set()
    rows: list[dict[str, Any]] = []
    while len(rows) < n:
        a = int(rng.integers(1, 201))
        b = int(rng.integers(1, 201))
        if a == b or (a, b) in seen:
            continue
        seen.add((a, b))
        rows.append({"follower_id": a, "followee_id": b})
    return rows


def _events(
    rng: np.random.Generator,
    n: int,
    start: date,
    end: date,
) -> list[dict[str, Any]]:
    start_dt = datetime(start.year, start.month, start.day, tzinfo=UTC)
    end_dt = datetime(end.year, end.month, end.day, tzinfo=UTC)
    span_sec = max(1, int((end_dt - start_dt).total_seconds()))
    rows: list[dict[str, Any]] = []
    event_id = 1

    # Inject sessionization-friendly bursts for some users.
    for user_id in range(1, 21):
        cursor = start_dt + timedelta(seconds=int(rng.integers(0, span_sec // 2)))
        for _ in range(int(rng.integers(4, 10))):
            rows.append(
                {
                    "event_id": event_id,
                    "user_id": user_id,
                    "event_name": str(rng.choice(EVENT_NAMES)),
                    "event_at": fmt_ts(cursor),
                }
            )
            event_id += 1
            gap_min = int(rng.choice([2, 5, 10, 45, 90]))
            cursor += timedelta(minutes=gap_min)

    while len(rows) < n:
        user_id = int(rng.integers(1, 501))
        when = start_dt + timedelta(seconds=int(rng.integers(0, span_sec)))
        rows.append(
            {
                "event_id": event_id,
                "user_id": user_id,
                "event_name": str(rng.choice(EVENT_NAMES)),
                "event_at": fmt_ts(when),
            }
        )
        event_id += 1
    return rows[:n]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--variant", type=Path, required=True)
    parser.add_argument("--scale", default="dev", choices=["dev", "full"])
    args = parser.parse_args()
    variant = load_json(args.variant)
    manifest = generate(args.out, variant, get_scale(args.scale)["interview"])
    write_json(args.out / "manifest.json", manifest)
    print(manifest["row_counts"])


if __name__ == "__main__":
    main()
