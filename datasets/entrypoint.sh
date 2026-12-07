#!/usr/bin/env bash
# One-shot: generate deterministic datasets, then load into sandbox DBs.
set -euo pipefail

SCALE="${DATASET_SCALE:-dev}"
OUT_DIR="${DATASET_OUT:-/data}"

echo "==> Generating datasets (scale=${SCALE}) into ${OUT_DIR}"
python /datasets/generate_all.py --scale "${SCALE}" --out "${OUT_DIR}"

echo "==> Loading into Postgres + ClickHouse"
if [[ "${MYSQL_LOAD:-0}" =~ ^(1|true|yes|on)$ ]]; then
  echo "==> MySQL load enabled"
fi
python /datasets/load.py --data "${OUT_DIR}"

echo "==> dataset-loader finished"
