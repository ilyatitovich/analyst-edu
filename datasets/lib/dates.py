from __future__ import annotations

from datetime import datetime, timedelta, timezone

import numpy as np

UTC = timezone.utc


def parse_iso(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(UTC)


def random_timestamps(
    rng: np.random.Generator,
    n: int,
    start: datetime,
    end: datetime,
) -> list[datetime]:
    """Uniform random timestamps in [start, end), timezone-aware UTC."""
    span = (end - start).total_seconds()
    offsets = rng.uniform(0, span, size=n)
    return [start + timedelta(seconds=float(s)) for s in offsets]


def fmt_ts(value: datetime) -> str:
    # Naive UTC wall time — Postgres TIMESTAMPTZ (UTC session) and ClickHouse DateTime64 UTC.
    return value.astimezone(UTC).strftime("%Y-%m-%d %H:%M:%S")
