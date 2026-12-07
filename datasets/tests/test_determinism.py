#!/usr/bin/env python3
"""Ensure generators are seed-stable and variants diverge."""

from __future__ import annotations

import hashlib
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from generate_all import generate_all  # noqa: E402


def _fingerprint(directory: Path) -> dict[str, str]:
    digests: dict[str, str] = {}
    for path in sorted(directory.rglob("*.csv")):
        digests[str(path.relative_to(directory))] = hashlib.sha256(path.read_bytes()).hexdigest()
    return digests


class DeterminismTests(unittest.TestCase):
    def test_same_seed_same_output(self) -> None:
        with tempfile.TemporaryDirectory() as first, tempfile.TemporaryDirectory() as second:
            generate_all(Path(first), "dev")
            generate_all(Path(second), "dev")
            self.assertEqual(_fingerprint(Path(first)), _fingerprint(Path(second)))

    def test_hidden_variants_differ(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            generate_all(out, "dev")
            ecom = hashlib.sha256((out / "ecommerce" / "orders.csv").read_bytes()).hexdigest()
            ecom_v2 = hashlib.sha256((out / "ecommerce_v2" / "orders.csv").read_bytes()).hexdigest()
            self.assertNotEqual(ecom, ecom_v2)

            mobile = hashlib.sha256((out / "mobile_game" / "ab_assignments.csv").read_bytes()).hexdigest()
            mobile_v2 = hashlib.sha256(
                (out / "mobile_game_v2" / "ab_assignments.csv").read_bytes()
            ).hexdigest()
            self.assertNotEqual(mobile, mobile_v2)


if __name__ == "__main__":
    unittest.main()
