#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base="${TMPDIR:-/tmp}/wildshift-baseline.html"
npm run --silent lint
python3 build.py
node tests/browser/build-ref.cjs "$(cat tests/baseline.ref)" "$base" >/dev/null
node tests/gameplay.cjs >/dev/null
node tests/net/run.cjs check --build Wildshift.html --against "$base" --jobs "${JOBS:-4}"
node tests/net/fuzz.cjs --baseline "$base" --candidate Wildshift.html --seeds 1-12 --seconds 12 --jobs 2 --quiet
node tests/browser/check.cjs --baseline "$base" --candidate Wildshift.html
if [ "${PERF:-0}" = 1 ]; then node tests/net/perf.cjs --baseline "$base" --candidate Wildshift.html --reps 5; fi
echo "Gate passed: gameplay is identical to $(cut -c1-12 tests/baseline.ref)."
