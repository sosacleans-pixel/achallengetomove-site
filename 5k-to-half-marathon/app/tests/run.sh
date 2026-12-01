#!/usr/bin/env bash
# Runs the 5K to Half Marathon app tests (Python + Playwright) against a local copy of the site.
# Needs: python3, `pip install playwright`, `playwright install chromium`.
# The plan file is paid content and is not in this repo. Point HM_PLAN_FILE at the plan JSON (backend repo,
# plan-data/half-marathon/half-marathon-plan.json) to run the plan and onboarding tests; without it those are skipped.
# Usage: bash 5k-to-half-marathon/app/tests/run.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
export ACTM_OUT="${ACTM_OUT:-/tmp/hm-test-out}"
port="${PORT:-8831}"
export ACTM_BASE="${ACTM_BASE:-http://127.0.0.1:$port/5k-to-half-marathon/app/}"
(cd "$root" && python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1) &
srv=$!
trap 'kill $srv 2>/dev/null || true' EXIT
sleep 1
python3 "$here/t_hm.py"
