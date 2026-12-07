"""Rebuild answer snapshots from real dev data (invoked by generate.mjs)."""
import json
import os
from pathlib import Path
import sys

os.environ.setdefault("MPLBACKEND", "Agg")
import pandas as pd

try:
    import matplotlib.pyplot as plt
except ImportError:  # pragma: no cover - optional for non-plotting tasks
    plt = None

root = Path(__file__).resolve().parents[2] / "datasets/out"
read_csv = pd.read_csv
answers = {}
for task in json.load(sys.stdin):
    task_id = task["id"]
    try:
        if task["check"]["mode"] == "function":
            scope = {}
            exec(task["code"], scope)
            for case in task["tests"]["cases"]:
                got = scope[task["check"]["expected_function"]](case["input"])
                if got != case["expected"]:
                    raise ValueError(f"{case['id']}: got {got}, expected {case['expected']}")
            continue
        by_variant = {}
        for variant in ["default", "v2"]:
            folder = root / (task["dataset"] + ("" if variant == "default" else "_v2"))
            # Map the browser's /data mount onto the local dev dataset.
            def from_mount(name, *args, **kwargs):
                if Path(name).parent != Path("/data"):
                    raise ValueError(f"Unexpected data mount: {name}")
                return read_csv(folder / Path(name).name, *args, **kwargs)
            pd.read_csv = from_mount
            scope = {}
            exec(compile(task["code"], task_id, "exec"), scope)
            by_variant[variant] = scope["result"]
            if plt is not None:
                plt.close("all")
        answers[task_id] = by_variant
    except Exception as exc:
        raise RuntimeError(f"Reference solution failed for {task_id}") from exc
json.dump(answers, sys.stdout, allow_nan=False, sort_keys=True)
