#!/usr/bin/env bash
# Prefer datasets/.venv when present; otherwise use python3 on PATH.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
if [[ -x "${ROOT}/.venv/bin/python" ]]; then
  exec "${ROOT}/.venv/bin/python" "$@"
fi
exec python3 "$@"
