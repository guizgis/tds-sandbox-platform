#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)

python3 "$ROOT_DIR/scripts/migration/contract_diff.py" \
  --python "$ROOT_DIR/data/migration/contracts/python-snapshot.json" \
  --java "$ROOT_DIR/data/migration/contracts/java-snapshot.json" \
  --output "$ROOT_DIR/data/migration/contract-diff-report.json"

python3 "$ROOT_DIR/scripts/migration/rollback_triggers.py" \
  --metrics "$ROOT_DIR/data/migration/metrics-sample.json" \
  --thresholds "$ROOT_DIR/data/migration/gate-thresholds.json" \
  --output "$ROOT_DIR/data/migration/rollback-trigger-report.json"

python3 "$ROOT_DIR/scripts/migration/cutover_gate.py" \
  --contract "$ROOT_DIR/data/migration/contract-diff-report.json" \
  --triggers "$ROOT_DIR/data/migration/rollback-trigger-report.json" \
  --output "$ROOT_DIR/data/migration/gate-report.json"
