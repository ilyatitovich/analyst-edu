#!/usr/bin/env python3
"""Generate all domain datasets and hidden variants into an output directory."""

from __future__ import annotations

import argparse
import importlib.util
import sys
from pathlib import Path
from typing import Any, Callable

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from lib.io_util import load_json, write_json  # noqa: E402
from lib.scale import get_scale  # noqa: E402

DOMAINS = (
    "ecommerce",
    "saas",
    "mobile_game",
    "interview",
    "marketing",
    "finance",
    "igaming",
)
VARIANTS = ("default", "v2")
# Extra anomaly variants keyed by domain.
EXTRA_VARIANTS: dict[str, tuple[str, ...]] = {
    "ecommerce": ("incident",),
}


def _load_generate(domain: str) -> Callable[..., dict[str, Any]]:
    path = ROOT / domain / "generate.py"
    spec = importlib.util.spec_from_file_location(f"{domain}_generate", path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load generator for {domain}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.generate


def generate_all(out_dir: Path, scale_name: str) -> list[dict[str, Any]]:
    scale = get_scale(scale_name)
    manifests: list[dict[str, Any]] = []
    out_dir.mkdir(parents=True, exist_ok=True)

    for domain in DOMAINS:
        generate = _load_generate(domain)
        domain_scale = scale[domain]  # type: ignore[literal-required]
        variant_names = list(VARIANTS) + list(EXTRA_VARIANTS.get(domain, ()))
        for variant_name in variant_names:
            variant = load_json(ROOT / domain / "variants" / f"{variant_name}.json")
            target = out_dir / variant["name"]
            print(f"Generating {variant['name']} (scale={scale_name})...")
            manifest = generate(target, variant, domain_scale)
            manifests.append(manifest)
            print(f"  -> {manifest['row_counts']}")

    write_json(
        out_dir / "index.json",
        {
            "scale": scale_name,
            "variants": [m["variant"] for m in manifests],
            "manifests": manifests,
        },
    )
    return manifests


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scale", choices=["dev", "full"], default="dev")
    parser.add_argument("--out", type=Path, default=ROOT / "out")
    args = parser.parse_args()
    generate_all(args.out, args.scale)
    print(f"Done. Output: {args.out}")


if __name__ == "__main__":
    main()
