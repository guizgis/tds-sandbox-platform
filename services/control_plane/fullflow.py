from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple


STAGE_ORDER = [
    "environment_ready",
    "data_onboarded",
    "development_completed",
    "export_completed",
]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def default_stages() -> Dict[str, Dict]:
    return {
        stage: {
            "state": "pending",
            "started_at": None,
            "ended_at": None,
            "failure_reason": None,
            "recoverable": None,
            "evidence": {},
        }
        for stage in STAGE_ORDER
    }


def new_acceptance_run(run_id: str, tenant_id: str, sandbox_id: str) -> Dict:
    return {
        "run_id": run_id,
        "tenant_id": tenant_id,
        "sandbox_id": sandbox_id,
        "status": "running",
        "gate_status": "blocked",
        "stages": default_stages(),
        "criteria_unmet": list(STAGE_ORDER),
        "reconciliation_needed": False,
        "reconciliation_notes": [],
    }


def stage_transition_allowed(stages: Dict[str, Dict], stage: str, state: str) -> Tuple[bool, Optional[str]]:
    if stage not in STAGE_ORDER:
        return False, f"unknown stage: {stage}"
    if state not in {"running", "succeeded", "failed", "blocked"}:
        return False, f"invalid state: {state}"
    if state == "succeeded":
        idx = STAGE_ORDER.index(stage)
        for dep in STAGE_ORDER[:idx]:
            if stages.get(dep, {}).get("state") != "succeeded":
                return False, f"dependency not satisfied: {dep} must be succeeded before {stage}"
    return True, None


def apply_stage_transition(
    run: Dict,
    stage: str,
    state: str,
    failure_reason: Optional[str] = None,
    recoverable: Optional[bool] = None,
    evidence: Optional[Dict] = None,
) -> Dict:
    updated = deepcopy(run)
    stage_state = dict(updated["stages"].get(stage) or {})
    if stage_state.get("started_at") is None:
        stage_state["started_at"] = now_iso()
    stage_state["state"] = state
    stage_state["failure_reason"] = failure_reason
    stage_state["recoverable"] = recoverable
    if evidence:
        merged = dict(stage_state.get("evidence") or {})
        merged.update(evidence)
        stage_state["evidence"] = merged
    if state in {"succeeded", "failed", "blocked"}:
        stage_state["ended_at"] = now_iso()
    updated["stages"][stage] = stage_state

    if state == "failed":
        updated["status"] = "failed"
        if recoverable is False:
            block_downstream(updated, stage, reason=failure_reason or f"{stage} terminal failure")
    elif state == "succeeded":
        if all(updated["stages"][s]["state"] == "succeeded" for s in STAGE_ORDER):
            updated["status"] = "succeeded"

    gate_status, unmet = evaluate_gate(updated["stages"])
    updated["gate_status"] = gate_status
    updated["criteria_unmet"] = unmet
    return updated


def block_downstream(run: Dict, failed_stage: str, reason: str) -> None:
    idx = STAGE_ORDER.index(failed_stage)
    for stage in STAGE_ORDER[idx + 1 :]:
        stage_state = dict(run["stages"].get(stage) or {})
        if stage_state.get("state") == "pending":
            stage_state["state"] = "blocked"
            stage_state["failure_reason"] = reason
            stage_state["recoverable"] = False
            stage_state["started_at"] = stage_state.get("started_at") or now_iso()
            stage_state["ended_at"] = now_iso()
            run["stages"][stage] = stage_state


def evaluate_gate(stages: Dict[str, Dict]) -> Tuple[str, List[str]]:
    unmet = []
    for stage in STAGE_ORDER:
        if stages.get(stage, {}).get("state") != "succeeded":
            unmet.append(stage)
    return ("ready", []) if not unmet else ("blocked", unmet)

