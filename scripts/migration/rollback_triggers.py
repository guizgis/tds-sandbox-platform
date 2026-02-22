#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
from typing import Dict, Any


def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate rollback triggers")
    parser.add_argument("--metrics", required=True, help="path to migration metrics json")
    parser.add_argument("--thresholds", default="data/migration/gate-thresholds.json", help="path to threshold config")
    parser.add_argument("--output", default="data/migration/rollback-trigger-report.json", help="output report path")
    args = parser.parse_args()

    metrics: Dict[str, Any] = json.loads(Path(args.metrics).read_text())
    thresholds: Dict[str, Any] = json.loads(Path(args.thresholds).read_text())

    checks = {
        "error_rate_delta": metrics.get("error_rate_delta", 0.0) <= thresholds["error_rate_delta_max"],
        "auth_failure_delta": metrics.get("auth_failure_delta", 0.0) <= thresholds["auth_failure_delta_max"],
        "latency_p95_regression": metrics.get("latency_p95_regression", 0.0) <= thresholds["latency_p95_regression_max"],
        "audit_gap_count": metrics.get("audit_gap_count", 0) <= thresholds["audit_gap_count_max"],
    }
    rollback_required = not all(checks.values())

    report = {
        "metrics": metrics,
        "thresholds": thresholds,
        "checks": checks,
        "rollback_required": rollback_required,
    }

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2, ensure_ascii=True))
    print(f"rollback-trigger report written: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
