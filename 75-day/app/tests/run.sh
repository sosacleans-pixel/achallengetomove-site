#!/usr/bin/env bash
# Runs the 75-Day app test suite (Python + Playwright) against a local copy of the site.
# Needs: python3, `pip install playwright pillow`, `playwright install chromium`.
# Usage: bash 75-day/app/tests/run.sh   (from the repo root or anywhere)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
export ACTM_OUT="${ACTM_OUT:-/tmp/75day-test-out}"
port="${PORT:-8821}"
export ACTM_BASE="${ACTM_BASE:-http://127.0.0.1:$port/75-day/app/}"
(cd "$root" && python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1) &
srv=$!
trap 'kill $srv 2>/dev/null || true' EXIT
sleep 1
node --test "$here/grace.test.mjs"
python3 "$here/t_pages.py"
python3 "$here/mkgeo.py"
python3 "$here/t_main.py"
python3 "$here/t_gate.py"
python3 "$here/t_grace.py"
