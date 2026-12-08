"""Row-count profiles. `dev` stays fast for local compose; `full` is production-like."""

from __future__ import annotations

from typing import TypedDict


class EcommerceScale(TypedDict):
    users: int
    items: int
    orders: int
    sessions: int


class SaasScale(TypedDict):
    accounts: int
    invoices: int
    events: int


class MobileScale(TypedDict):
    installs: int
    sessions: int
    purchases: int
    ab_assignments: int


class InterviewScale(TypedDict):
    employees: int
    logins: int
    transactions: int
    customers: int
    products: int
    sales: int
    scores: int
    follows: int
    events: int


class MarketingScale(TypedDict):
    campaigns: int
    users: int
    touchpoints: int
    conversions: int


class FinanceScale(TypedDict):
    cost_centres: int
    gl_entries: int


class IgamingScale(TypedDict):
    players: int
    deposits: int
    bets: int
    bonuses: int


class ScaleProfile(TypedDict):
    ecommerce: EcommerceScale
    saas: SaasScale
    mobile_game: MobileScale
    interview: InterviewScale
    marketing: MarketingScale
    finance: FinanceScale
    igaming: IgamingScale


SCALES: dict[str, ScaleProfile] = {
    "dev": {
        "ecommerce": {
            "users": 2_000,
            "items": 250,
            "orders": 8_000,
            "sessions": 40_000,
        },
        "saas": {
            "accounts": 1_500,
            "invoices": 12_000,
            "events": 60_000,
        },
        "mobile_game": {
            "installs": 5_000,
            "sessions": 80_000,
            "purchases": 6_000,
            "ab_assignments": 5_000,
        },
        "interview": {
            "employees": 400,
            "logins": 4_000,
            "transactions": 3_000,
            "customers": 500,
            "products": 80,
            "sales": 3_000,
            "scores": 200,
            "follows": 1_200,
            "events": 5_000,
        },
        "marketing": {
            "campaigns": 40,
            "users": 3_000,
            "touchpoints": 25_000,
            "conversions": 2_000,
        },
        "finance": {
            "cost_centres": 12,
            "gl_entries": 8_000,
        },
        "igaming": {
            "players": 4_000,
            "deposits": 8_000,
            "bets": 40_000,
            "bonuses": 5_000,
        },
    },
    "full": {
        "ecommerce": {
            "users": 50_000,
            "items": 2_000,
            "orders": 250_000,
            "sessions": 2_000_000,
        },
        "saas": {
            "accounts": 25_000,
            "invoices": 200_000,
            "events": 1_500_000,
        },
        "mobile_game": {
            "installs": 100_000,
            "sessions": 3_000_000,
            "purchases": 120_000,
            "ab_assignments": 100_000,
        },
        "interview": {
            "employees": 2_000,
            "logins": 40_000,
            "transactions": 30_000,
            "customers": 5_000,
            "products": 500,
            "sales": 40_000,
            "scores": 1_000,
            "follows": 8_000,
            "events": 50_000,
        },
        "marketing": {
            "campaigns": 120,
            "users": 50_000,
            "touchpoints": 500_000,
            "conversions": 40_000,
        },
        "finance": {
            "cost_centres": 40,
            "gl_entries": 200_000,
        },
        "igaming": {
            "players": 50_000,
            "deposits": 120_000,
            "bets": 1_000_000,
            "bonuses": 80_000,
        },
    },
}


def get_scale(name: str) -> ScaleProfile:
    try:
        return SCALES[name]
    except KeyError as exc:
        known = ", ".join(sorted(SCALES))
        raise SystemExit(f"Unknown scale {name!r}. Expected one of: {known}") from exc
