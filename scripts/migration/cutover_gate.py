#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
from typing import Dict, Any


def main() -> int:
    parser = argparse.ArgumentParser(description="Approve/deny cutover based on contract and trigger reports")
    parser.add_argument("--contract", default="data/migration/contract-diff-report.json")
    parser.add_argument("--triggers", default="data/migration/rollback-trigger-report.json")
    parser.add_argument("--output", default="data/migration/gate-report.json")
    args = parser.parse_args()

    contract: Dict[str, Any] = json.loads(Path(args.contract).read_text())
    triggers: Dict[str, Any] = json.loads(Path(args.triggers).read_text())

    contract_ok = contract.get("summary", {}).get("breakings", 1) == 0
    triggers_ok = not triggers.get("rollback_required", True)

    approved = contract_ok and triggers_ok
    reasons = []
    if not contract_ok:
        reasons.append("contract breaking changes detected")
    if not triggers_ok:
        reasons.append("rollback trigger threshold breached")

    result = {
        "approved": approved,
        "contract_ok": contract_ok,
        "triggers_ok": triggers_ok,
        "reasons": reasons,
        "contract_summary": contract.get("summary", {}),
        "trigger_checks": triggers.get("checks", {}),
    }

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, indent=2, ensure_ascii=True))
    print(f"cutover gate report written: {out}")
    return 0 if approved else 2


if __name__ == "__main__":
    raise SystemExit(main())
