#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
from typing import Any, Dict, List, Tuple


def flatten(obj: Any, prefix: str = "") -> Dict[str, str]:
    out: Dict[str, str] = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            child = f"{prefix}.{k}" if prefix else k
            out.update(flatten(v, child))
    elif isinstance(obj, list):
        out[prefix] = "list"
        if obj:
            out.update(flatten(obj[0], f"{prefix}[]"))
    else:
        out[prefix] = type(obj).__name__
    return out


def compare_endpoint(py: Dict[str, Any], jv: Dict[str, Any]) -> Tuple[List[str], List[str]]:
    warnings: List[str] = []
    breakings: List[str] = []

    py_status = py.get("status")
    jv_status = jv.get("status")
    if py_status != jv_status:
        breakings.append(f"status mismatch: python={py_status} java={jv_status}")

    py_body = flatten(py.get("body", {}))
    jv_body = flatten(jv.get("body", {}))
    for key, typ in py_body.items():
        if key not in jv_body:
            breakings.append(f"missing field in java: {key}")
        elif jv_body[key] != typ:
            breakings.append(f"type mismatch on {key}: python={typ} java={jv_body[key]}")
    for key in jv_body.keys():
        if key not in py_body:
            warnings.append(f"extra field in java: {key}")

    py_err = py.get("error_model", {})
    jv_err = jv.get("error_model", {})
    if py_err != jv_err:
        breakings.append("error model mismatch")

    return warnings, breakings


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate contract diff report for python/java endpoint snapshots")
    parser.add_argument("--python", required=True, help="path to python response snapshots")
    parser.add_argument("--java", required=True, help="path to java response snapshots")
    parser.add_argument("--output", default="data/migration/contract-diff-report.json", help="report output path")
    args = parser.parse_args()

    py = json.loads(Path(args.python).read_text())
    jv = json.loads(Path(args.java).read_text())

    report: Dict[str, Any] = {
        "summary": {"total": 0, "warnings": 0, "breakings": 0},
        "endpoints": [],
    }

    endpoints = sorted(set(py.keys()) | set(jv.keys()))
    for ep in endpoints:
        report["summary"]["total"] += 1
        if ep not in py:
            report["endpoints"].append({"endpoint": ep, "warnings": [], "breakings": ["missing in python snapshot"]})
            report["summary"]["breakings"] += 1
            continue
        if ep not in jv:
            report["endpoints"].append({"endpoint": ep, "warnings": [], "breakings": ["missing in java snapshot"]})
            report["summary"]["breakings"] += 1
            continue

        warnings, breakings = compare_endpoint(py[ep], jv[ep])
        report["endpoints"].append({"endpoint": ep, "warnings": warnings, "breakings": breakings})
        report["summary"]["warnings"] += len(warnings)
        report["summary"]["breakings"] += len(breakings)

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2, ensure_ascii=True))
    print(f"contract-diff report written: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
