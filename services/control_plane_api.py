from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Dict, Iterable, Optional

from flask import Flask, jsonify, request
from flask_cors import CORS
from psycopg.errors import UniqueViolation

from services.control_plane.agent_resilience import PolicySnapshotCache
from services.control_plane.metering import make_metering_event
from services.control_plane.policy_simulation import (
    PolicyVersionState,
    SimulationGate,
    next_state,
    run_simulation,
)
from services.control_plane.slo_governance import GovernanceDecision, SLOConfig, SLOSnapshot, evaluate_slo
from services.control_plane.tiered_scheduler import SchedulerConfig, TaskSpec, TieredScheduler
from services.control_plane.fullflow import (
    STAGE_ORDER,
    apply_stage_transition,
    new_acceptance_run,
    stage_transition_allowed,
)
from services.control_plane_db import (
    create_acceptance_run,
    create_export_request,
    ensure_schema,
    export_reconciliation_view,
    get_acceptance_run,
    get_agent_state,
    get_audit_event,
    get_dataset_binding,
    get_export_request,
    get_export_request_by_key,
    get_scheduler_state,
    get_simulation,
    get_slo_config,
    insert_audit_event,
    insert_metering_event,
    list_acceptance_runs,
    list_audit_events_for_run,
    list_simulations,
    list_slo_configs,
    metering_billing_view,
    metering_quota_view,
    save_agent_backfill,
    save_simulation,
    set_aggregation_version,
    update_acceptance_run,
    update_export_request,
    upsert_dataset_binding,
    upsert_agent_state,
    upsert_scheduler_state,
    upsert_slo_config,
)

app = Flask(__name__)
CORS(app)

# In-memory runtime state for scheduling and agent decisions.
SCHEDULER = TieredScheduler(warm_capacity=20, cold_capacity=100, config=SchedulerConfig())
AGENTS: Dict[str, PolicySnapshotCache] = {}
CRITICAL_AUDIT_EVENT_TYPES = {
    "onboarding-precheck",
    "onboarding-bind",
    "development-complete",
    "export-requested",
    "export-approved",
    "export-executed",
    "export-retry",
}


def _required(payload: Dict, fields: Iterable[str]) -> Optional[tuple]:
    missing = [field for field in fields if payload.get(field) in (None, "")]
    if missing:
        return jsonify({"error": "missing required fields", "missing": missing}), 400
    return None


def _json_datetime(raw: Optional[str]) -> datetime:
    if not raw:
        return datetime.now(timezone.utc)
    return datetime.fromisoformat(raw)


def _emit_audit(payload: Dict) -> str:
    event = {
        "event_id": payload.get("event_id") or str(uuid.uuid4()),
        "tenant_id": payload["tenant_id"],
        "sandbox_id": payload["sandbox_id"],
        "event_type": payload["event_type"],
        "occurred_at": _json_datetime(payload.get("occurred_at")),
        "policy_version": payload.get("policy_version"),
        "input_hash": payload.get("input_hash"),
        "payload": payload.get("payload") or {},
    }
    if event["event_type"] in CRITICAL_AUDIT_EVENT_TYPES and (
        not event["tenant_id"] or not event["sandbox_id"] or not event["policy_version"] or not event["input_hash"]
    ):
        raise ValueError("critical audit events require tenant_id, sandbox_id, policy_version, input_hash")
    insert_audit_event(event)
    return event["event_id"]


def _metering_with_reconciliation(run: Dict, metering_payload: Dict, note: str) -> Dict:
    inserted = insert_metering_event(make_metering_event(**metering_payload))
    if inserted:
        return run
    updated = dict(run)
    updated["reconciliation_needed"] = True
    notes = list(updated.get("reconciliation_notes") or [])
    notes.append(note)
    updated["reconciliation_notes"] = notes
    update_acceptance_run(updated)
    return updated


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@app.route("/v1/admin/init-db", methods=["POST"])
def init_db():
    ensure_schema()
    return jsonify({"status": "initialized"})


@app.route("/v1/acceptance/runs", methods=["POST"])
def create_acceptance():
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id"))
    if missing:
        return missing
    run = new_acceptance_run(payload.get("run_id") or str(uuid.uuid4()), payload["tenant_id"], payload["sandbox_id"])
    assertions = payload.get("environment_assertions") or {}
    required_assertions = ("runtime", "network", "egress")
    if all(bool(assertions.get(key)) for key in required_assertions):
        run = apply_stage_transition(
            run,
            "environment_ready",
            "succeeded",
            recoverable=False,
            evidence={key: "passed" for key in required_assertions},
        )
    else:
        missing_assertions = [key for key in required_assertions if not assertions.get(key)]
        run = apply_stage_transition(
            run,
            "environment_ready",
            "failed",
            failure_reason=f"isolation assertion failed: {','.join(missing_assertions)}",
            recoverable=False,
            evidence={key: bool(assertions.get(key)) for key in required_assertions},
        )
    create_acceptance_run(run)
    return jsonify(run), 201


@app.route("/v1/acceptance/runs", methods=["GET"])
def list_acceptance():
    return jsonify(
        list_acceptance_runs(
            tenant_id=request.args.get("tenant_id"),
            sandbox_id=request.args.get("sandbox_id"),
        )
    )


@app.route("/v1/acceptance/runs/<run_id>", methods=["GET"])
def get_acceptance(run_id: str):
    row = get_acceptance_run(run_id)
    if not row:
        return jsonify({"error": "acceptance run not found"}), 404
    return jsonify(row)


@app.route("/v1/acceptance/runs/<run_id>/stage", methods=["POST"])
def transition_acceptance_stage(run_id: str):
    payload = request.json or {}
    missing = _required(payload, ("stage", "state"))
    if missing:
        return missing
    run = get_acceptance_run(run_id)
    if not run:
        return jsonify({"error": "acceptance run not found"}), 404
    allowed, reason = stage_transition_allowed(run["stages"], payload["stage"], payload["state"])
    if not allowed:
        return jsonify({"error": "invalid stage transition", "reason": reason}), 409
    updated = apply_stage_transition(
        run,
        payload["stage"],
        payload["state"],
        failure_reason=payload.get("failure_reason"),
        recoverable=payload.get("recoverable"),
        evidence=payload.get("evidence"),
    )
    update_acceptance_run(updated)
    return jsonify(updated)


@app.route("/v1/datasets/bindings", methods=["POST"])
def register_dataset_binding():
    payload = request.json or {}
    missing = _required(payload, ("dataset_id", "tenant_id", "pvc_name"))
    if missing:
        return missing
    upsert_dataset_binding(
        {
            "dataset_id": payload["dataset_id"],
            "tenant_id": payload["tenant_id"],
            "pvc_name": payload["pvc_name"],
            "bound_sandbox_id": payload.get("bound_sandbox_id"),
        }
    )
    return jsonify({"status": "saved", "dataset_id": payload["dataset_id"]})


def _validate_policy_trace(payload: Dict):
    if not payload.get("policy_version") or not payload.get("input_hash"):
        return jsonify({"error": "policy trace fields required", "missing": ["policy_version", "input_hash"]}), 400
    return None


@app.route("/v1/onboarding/precheck", methods=["POST"])
def onboarding_precheck():
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id", "run_id", "dataset_id"))
    if missing:
        return missing
    trace_error = _validate_policy_trace(payload)
    if trace_error:
        return trace_error

    run = get_acceptance_run(payload["run_id"])
    if not run:
        return jsonify({"error": "acceptance run not found"}), 404
    if run["stages"]["environment_ready"]["state"] != "succeeded":
        return jsonify({"error": "environment_ready must be succeeded before onboarding"}), 409

    binding = get_dataset_binding(payload["dataset_id"])
    if not binding:
        return jsonify({"ok": False, "reason": "dataset binding not found"}), 404
    if binding["tenant_id"] != payload["tenant_id"]:
        return jsonify({"ok": False, "reason": "dataset tenant mismatch"}), 403

    event_id = _emit_audit(
        {
            "tenant_id": payload["tenant_id"],
            "sandbox_id": payload["sandbox_id"],
            "event_type": "onboarding-precheck",
            "policy_version": payload["policy_version"],
            "input_hash": payload["input_hash"],
            "payload": {"acceptance_run_id": payload["run_id"], "dataset_id": payload["dataset_id"], "status": "ok"},
        }
    )
    return jsonify({"ok": True, "dataset_id": payload["dataset_id"], "pvc_name": binding["pvc_name"], "audit_event_id": event_id})


@app.route("/v1/onboarding/bind", methods=["POST"])
def onboarding_bind():
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id", "run_id", "dataset_id"))
    if missing:
        return missing
    trace_error = _validate_policy_trace(payload)
    if trace_error:
        return trace_error
    run = get_acceptance_run(payload["run_id"])
    if not run:
        return jsonify({"error": "acceptance run not found"}), 404
    binding = get_dataset_binding(payload["dataset_id"])
    if not binding or binding["tenant_id"] != payload["tenant_id"]:
        updated = apply_stage_transition(
            run,
            "data_onboarded",
            "failed",
            failure_reason="dataset binding validation failed",
            recoverable=True,
        )
        update_acceptance_run(updated)
        return jsonify({"status": "failed", "reason": "dataset binding validation failed", "run": updated}), 409

    allowed, reason = stage_transition_allowed(run["stages"], "data_onboarded", "succeeded")
    if not allowed:
        return jsonify({"error": "invalid stage transition", "reason": reason}), 409

    upsert_dataset_binding({**binding, "bound_sandbox_id": payload["sandbox_id"]})
    updated = apply_stage_transition(run, "data_onboarded", "succeeded", recoverable=False)
    update_acceptance_run(updated)
    audit_event_id = _emit_audit(
        {
            "tenant_id": payload["tenant_id"],
            "sandbox_id": payload["sandbox_id"],
            "event_type": "onboarding-bind",
            "policy_version": payload["policy_version"],
            "input_hash": payload["input_hash"],
            "payload": {
                "acceptance_run_id": payload["run_id"],
                "dataset_id": payload["dataset_id"],
                "pvc_name": binding["pvc_name"],
            },
        }
    )
    metering_input = {
        "event_id": str(uuid.uuid4()),
        "schema_version": "v1",
        "tenant_id": payload["tenant_id"],
        "task_id": payload["run_id"],
        "event_type": "data_onboarding_ops",
        "occurred_at": datetime.now(timezone.utc),
        "trace_id": payload.get("trace_id", payload["run_id"]),
        "value": float(payload.get("metering_value", 1)),
        "unit": "count",
        "metadata": {"sandbox_id": payload["sandbox_id"], "dataset_id": payload["dataset_id"]},
    }
    updated = _metering_with_reconciliation(updated, metering_input, "onboarding metering write failed")
    return jsonify({"status": "bound", "audit_event_id": audit_event_id, "run": updated})


@app.route("/v1/development/complete", methods=["POST"])
def complete_development():
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id", "run_id"))
    if missing:
        return missing
    trace_error = _validate_policy_trace(payload)
    if trace_error:
        return trace_error
    run = get_acceptance_run(payload["run_id"])
    if not run:
        return jsonify({"error": "acceptance run not found"}), 404

    allowed, reason = stage_transition_allowed(run["stages"], "development_completed", "succeeded")
    if not allowed:
        return jsonify({"error": "invalid stage transition", "reason": reason}), 409

    updated = apply_stage_transition(run, "development_completed", "succeeded")
    update_acceptance_run(updated)
    audit_event_id = _emit_audit(
        {
            "tenant_id": payload["tenant_id"],
            "sandbox_id": payload["sandbox_id"],
            "event_type": "development-complete",
            "policy_version": payload["policy_version"],
            "input_hash": payload["input_hash"],
            "payload": {"acceptance_run_id": payload["run_id"], "units": payload.get("units", 1)},
        }
    )
    metering_input = {
        "event_id": str(uuid.uuid4()),
        "schema_version": "v1",
        "tenant_id": payload["tenant_id"],
        "task_id": payload["run_id"],
        "event_type": "development_execution_units",
        "occurred_at": datetime.now(timezone.utc),
        "trace_id": payload.get("trace_id", payload["run_id"]),
        "value": float(payload.get("units", 1)),
        "unit": "units",
        "metadata": {"sandbox_id": payload["sandbox_id"]},
    }
    updated = _metering_with_reconciliation(updated, metering_input, "development metering write failed")
    return jsonify({"status": "completed", "audit_event_id": audit_event_id, "run": updated})


@app.route("/v1/exports/requests", methods=["POST"])
def create_export():
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id", "run_id"))
    if missing:
        return missing
    trace_error = _validate_policy_trace(payload)
    if trace_error:
        return trace_error
    run = get_acceptance_run(payload["run_id"])
    if not run:
        return jsonify({"error": "acceptance run not found"}), 404
    if run["stages"]["development_completed"]["state"] != "succeeded":
        return jsonify({"error": "development_completed must be succeeded before export request"}), 409
    request_id = payload.get("request_id") or str(uuid.uuid4())
    row = {
        "request_id": request_id,
        "tenant_id": payload["tenant_id"],
        "sandbox_id": payload["sandbox_id"],
        "run_id": payload["run_id"],
        "idempotency_key": payload.get("idempotency_key") or request_id,
        "approval_ref": None,
        "status": "requested",
        "retry_count": 0,
        "max_retries": int(payload.get("max_retries", 3)),
        "execution_receipt_id": None,
        "failure_reason": None,
    }
    try:
        create_export_request(row)
    except UniqueViolation:
        existing = get_export_request_by_key(row["idempotency_key"])
        return jsonify({"status": "duplicate", "request": existing}), 200

    audit_event_id = _emit_audit(
        {
            "tenant_id": payload["tenant_id"],
            "sandbox_id": payload["sandbox_id"],
            "event_type": "export-requested",
            "policy_version": payload["policy_version"],
            "input_hash": payload["input_hash"],
            "payload": {"acceptance_run_id": payload["run_id"], "request_id": request_id},
        }
    )
    return jsonify({"request": row, "audit_event_id": audit_event_id}), 201


@app.route("/v1/exports/requests/<request_id>/approve", methods=["POST"])
def approve_export(request_id: str):
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id", "approval_ref", "policy_version", "input_hash"))
    if missing:
        return missing
    row = get_export_request(request_id)
    if not row:
        return jsonify({"error": "export request not found"}), 404
    row["approval_ref"] = payload["approval_ref"]
    row["status"] = "approved"
    update_export_request(row)
    audit_event_id = _emit_audit(
        {
            "tenant_id": payload["tenant_id"],
            "sandbox_id": payload["sandbox_id"],
            "event_type": "export-approved",
            "policy_version": payload["policy_version"],
            "input_hash": payload["input_hash"],
            "payload": {"acceptance_run_id": row["run_id"], "request_id": request_id, "approval_ref": payload["approval_ref"]},
        }
    )
    return jsonify({"request": row, "audit_event_id": audit_event_id})


def _execute_export_request(row: Dict, payload: Dict, is_retry: bool):
    run = get_acceptance_run(row["run_id"])
    if not run:
        return jsonify({"error": "acceptance run not found"}), 404
    if row["status"] == "succeeded":
        return jsonify({"status": "idempotent-replay", "request": row}), 200
    if row["status"] not in {"approved", "retry_scheduled", "failed"}:
        return jsonify({"error": "approval required"}), 409

    force_fail = bool(payload.get("force_fail"))
    if force_fail:
        row["retry_count"] = int(row["retry_count"]) + 1
        if row["retry_count"] <= int(row["max_retries"]):
            row["status"] = "retry_scheduled"
            row["failure_reason"] = "transient export failure"
            retryable = True
        else:
            row["status"] = "failed"
            row["failure_reason"] = "retry limit exceeded"
            retryable = False
        update_export_request(row)
        updated = apply_stage_transition(
            run,
            "export_completed",
            "failed",
            failure_reason=row["failure_reason"],
            recoverable=retryable,
        )
        update_acceptance_run(updated)
        event_type = "export-retry" if is_retry else "export-executed"
        audit_event_id = _emit_audit(
            {
                "tenant_id": row["tenant_id"],
                "sandbox_id": row["sandbox_id"],
                "event_type": event_type,
                "policy_version": payload["policy_version"],
                "input_hash": payload["input_hash"],
                "payload": {
                    "acceptance_run_id": row["run_id"],
                    "request_id": row["request_id"],
                    "status": row["status"],
                    "retry_count": row["retry_count"],
                },
            }
        )
        return (
            jsonify(
                {
                    "status": row["status"],
                    "retryable": retryable,
                    "request": row,
                    "audit_event_id": audit_event_id,
                    "run": updated,
                }
            ),
            202,
        )

    row["status"] = "succeeded"
    row["execution_receipt_id"] = row.get("execution_receipt_id") or str(uuid.uuid4())
    row["failure_reason"] = None
    update_export_request(row)

    updated = apply_stage_transition(run, "export_completed", "succeeded")
    update_acceptance_run(updated)
    audit_event_id = _emit_audit(
        {
            "tenant_id": row["tenant_id"],
            "sandbox_id": row["sandbox_id"],
            "event_type": "export-executed",
            "policy_version": payload["policy_version"],
            "input_hash": payload["input_hash"],
            "payload": {
                "acceptance_run_id": row["run_id"],
                "request_id": row["request_id"],
                "execution_receipt_id": row["execution_receipt_id"],
            },
        }
    )
    metering_input = {
        "event_id": str(uuid.uuid4()),
        "schema_version": "v1",
        "tenant_id": row["tenant_id"],
        "task_id": row["request_id"],
        "event_type": "result_export_ops",
        "occurred_at": datetime.now(timezone.utc),
        "trace_id": payload.get("trace_id", row["run_id"]),
        "value": float(payload.get("metering_value", 1)),
        "unit": "count",
        "metadata": {
            "sandbox_id": row["sandbox_id"],
            "run_id": row["run_id"],
            "approval_ref": row["approval_ref"],
            "execution_receipt_id": row["execution_receipt_id"],
        },
    }
    updated = _metering_with_reconciliation(updated, metering_input, "export metering write failed")
    return jsonify({"status": "succeeded", "request": row, "audit_event_id": audit_event_id, "run": updated}), 200


@app.route("/v1/exports/execute", methods=["POST"])
def execute_export():
    payload = request.json or {}
    missing = _required(payload, ("request_id", "policy_version", "input_hash"))
    if missing:
        return missing
    row = get_export_request(payload["request_id"])
    if not row:
        return jsonify({"error": "export request not found"}), 404
    return _execute_export_request(row, payload, is_retry=False)


@app.route("/v1/exports/requests/<request_id>/retry", methods=["POST"])
def retry_export(request_id: str):
    payload = request.json or {}
    missing = _required(payload, ("policy_version", "input_hash"))
    if missing:
        return missing
    row = get_export_request(request_id)
    if not row:
        return jsonify({"error": "export request not found"}), 404
    return _execute_export_request(row, payload, is_retry=True)


@app.route("/v1/metering/reconciliation", methods=["GET"])
def metering_reconciliation():
    tenant_id = request.args.get("tenant_id")
    if not tenant_id:
        return jsonify({"error": "tenant_id is required"}), 400
    rows = export_reconciliation_view(tenant_id, request.args.get("sandbox_id"))
    return jsonify(rows)


@app.route("/v1/policies/replay", methods=["POST"])
def replay_policy_decision():
    payload = request.json or {}
    missing = _required(payload, ("event_id",))
    if missing:
        return missing
    row = get_audit_event(payload["event_id"])
    if not row:
        return jsonify({"error": "audit event not found"}), 404
    original = {"policy_version": row.get("policy_version"), "input_hash": row.get("input_hash")}
    replayed = {
        "policy_version": payload.get("policy_version", original["policy_version"]),
        "input_hash": payload.get("input_hash", original["input_hash"]),
    }
    return jsonify(
        {
            "event_id": row["event_id"],
            "original": original,
            "replayed": replayed,
            "matched": original == replayed,
        }
    )


@app.route("/v1/audit/chain", methods=["GET"])
def audit_chain():
    run_id = request.args.get("run_id")
    if not run_id:
        return jsonify({"error": "run_id is required"}), 400
    rows = list_audit_events_for_run(run_id)
    types = {row["event_type"] for row in rows}
    required = {"onboarding-bind", "development-complete", "export-executed"}
    missing = sorted(required - types)
    return jsonify(
        {
            "run_id": run_id,
            "integrity": not missing,
            "missing_phases": missing,
            "events": rows,
        }
    )


@app.route("/v1/policies/simulations", methods=["GET"])
def get_simulations():
    return jsonify(list_simulations())


@app.route("/v1/policies/simulations", methods=["POST"])
def create_simulation():
    payload = request.json or {}
    policy_version = payload.get("policy_version", "v1")
    samples = payload.get("samples", [])
    gate_cfg = payload.get("gate", {})
    gate = SimulationGate(
        min_coverage=float(gate_cfg.get("min_coverage", 0.95)),
        max_false_block_rate=float(gate_cfg.get("max_false_block_rate", 0.01)),
    )

    report = run_simulation(samples, gate)
    simulation_id = payload.get("simulation_id") or str(uuid.uuid4())
    state = next_state(PolicyVersionState.SIMULATION, report, approved=False)
    row = {
        "simulation_id": simulation_id,
        "policy_version": policy_version,
        "state": state.value,
        "coverage": report.coverage,
        "false_block_rate": report.false_block_rate,
        "hit_rate": report.hit_rate,
        "reject_rate": report.reject_rate,
        "impacted_jobs": report.impacted_jobs,
        "gate_min_coverage": gate.min_coverage,
        "gate_max_false_block_rate": gate.max_false_block_rate,
        "approved": False,
    }
    save_simulation(row)
    return jsonify(row)


@app.route("/v1/policies/simulations/<simulation_id>/approve", methods=["POST"])
def approve_simulation(simulation_id: str):
    row = get_simulation(simulation_id)
    if not row:
        return jsonify({"error": "simulation not found"}), 404

    state = next_state(
        PolicyVersionState.SIMULATION,
        type("R", (), {"coverage": row["coverage"], "false_block_rate": row["false_block_rate"]})(),
        approved=True,
    )
    row["state"] = state.value
    row["approved"] = True
    save_simulation(row)
    return jsonify(row)


@app.route("/v1/slo/configs", methods=["GET"])
def slo_configs():
    tenant_id = request.args.get("tenant_id")
    if tenant_id:
        row = get_slo_config(tenant_id)
        return jsonify(row or {})
    return jsonify(list_slo_configs())


@app.route("/v1/slo/configs", methods=["POST"])
def upsert_slo():
    payload = request.json or {}
    config = SLOConfig(
        tenant_id=payload["tenant_id"],
        startup_latency_p95_ms=int(payload["startup_latency_p95_ms"]),
        job_success_rate=float(payload["job_success_rate"]),
        audit_integrity_rate=float(payload["audit_integrity_rate"]),
        windows=payload.get("windows", ["5m", "1h", "24h"]),
        continuous_breach_threshold=int(payload.get("continuous_breach_threshold", 3)),
    )
    config.validate()
    upsert_slo_config(
        {
            "tenant_id": config.tenant_id,
            "startup_latency_p95_ms": config.startup_latency_p95_ms,
            "job_success_rate": config.job_success_rate,
            "audit_integrity_rate": config.audit_integrity_rate,
            "windows": config.windows,
            "continuous_breach_threshold": config.continuous_breach_threshold,
        }
    )
    return jsonify({"status": "saved", "tenant_id": config.tenant_id})


@app.route("/v1/slo/evaluate", methods=["POST"])
def evaluate_slo_api():
    payload = request.json or {}
    row = get_slo_config(payload["tenant_id"])
    if not row:
        return jsonify({"error": "slo config not found"}), 404

    config = SLOConfig(
        tenant_id=row["tenant_id"],
        startup_latency_p95_ms=row["startup_latency_p95_ms"],
        job_success_rate=row["job_success_rate"],
        audit_integrity_rate=row["audit_integrity_rate"],
        windows=row["windows"],
        continuous_breach_threshold=row["continuous_breach_threshold"],
    )
    snapshot = payload.get("snapshot", {})
    decision = evaluate_slo(
        config,
        SLOSnapshot(
            startup_latency_p95_ms=int(snapshot.get("startup_latency_p95_ms", 0)),
            job_success_rate=float(snapshot.get("job_success_rate", 0)),
            audit_integrity_rate=float(snapshot.get("audit_integrity_rate", 0)),
        ),
        consecutive_breaches=int(payload.get("consecutive_breaches", 0)),
    )
    return jsonify({"breached": decision.breached, "actions": decision.actions})


@app.route("/v1/metering/events", methods=["POST"])
def ingest_metering_event():
    payload = request.json or {}
    event = make_metering_event(
        event_id=payload["event_id"],
        schema_version=payload["schema_version"],
        tenant_id=payload["tenant_id"],
        task_id=payload["task_id"],
        event_type=payload["event_type"],
        occurred_at=datetime.fromisoformat(payload["occurred_at"]),
        trace_id=payload["trace_id"],
        value=float(payload.get("value", 0)),
        unit=payload.get("unit", "count"),
        metadata=payload.get("metadata"),
    )
    inserted = insert_metering_event(event)
    return jsonify({"inserted": inserted})


@app.route("/v1/metering/quota", methods=["GET"])
def quota_view_api():
    tenant_id = request.args.get("tenant_id")
    return jsonify(metering_quota_view(tenant_id))


@app.route("/v1/metering/billing", methods=["GET"])
def billing_view_api():
    tenant_id = request.args["tenant_id"]
    period = request.args["period"]
    return jsonify(metering_billing_view(tenant_id, period))


@app.route("/v1/metering/aggregation-version", methods=["POST"])
def update_aggregation_version():
    payload = request.json or {}
    set_aggregation_version(payload["aggregation_version"])
    return jsonify({"status": "ok"})


@app.route("/v1/scheduler/allocate", methods=["POST"])
def scheduler_allocate():
    payload = request.json or {}
    task = TaskSpec(
        task_id=payload["task_id"],
        tenant_id=payload["tenant_id"],
        risk_level=payload.get("risk_level", "low"),
        latency_target_s=int(payload.get("latency_target_s", 60)),
        runtime_profile=payload.get("runtime_profile", "cpu"),
        priority=int(payload.get("priority", 1)),
    )
    pool = SCHEDULER.allocate_pool(task)
    return jsonify({"pool": pool, "warm_hit_p95": SCHEDULER.warm_hit_p95()})


@app.route("/v1/scheduler/preempt", methods=["POST"])
def scheduler_preempt():
    payload = request.json or {}
    winner = payload["winner_tenant"]
    loser = payload["loser_tenant"]
    SCHEDULER.running_by_tenant[winner] = int(payload.get("winner_running", 1))
    SCHEDULER.running_by_tenant[loser] = int(payload.get("loser_running", 2))
    allowed = SCHEDULER.preempt(winner, loser)
    upsert_scheduler_state(winner, SCHEDULER.preemption_share_by_tenant.get(winner, 0.0), SCHEDULER.running_by_tenant.get(winner, 0))
    upsert_scheduler_state(loser, SCHEDULER.preemption_share_by_tenant.get(loser, 0.0), SCHEDULER.running_by_tenant.get(loser, 0))
    return jsonify({"allowed": allowed})


@app.route("/v1/scheduler/state", methods=["GET"])
def scheduler_state():
    tenant_id = request.args["tenant_id"]
    return jsonify(get_scheduler_state(tenant_id))


def _agent_cache(agent_id: str) -> PolicySnapshotCache:
    cache = AGENTS.get(agent_id)
    if cache is None:
        cache = PolicySnapshotCache(os.environ.get("TDS_AGENT_SIGNING_SECRET", "tds-secret"))
        AGENTS[agent_id] = cache
    return cache


@app.route("/v1/agents/<agent_id>/snapshot", methods=["POST"])
def agent_snapshot(agent_id: str):
    payload = request.json or {}
    cache = _agent_cache(agent_id)
    snapshot = cache.load_snapshot(payload["version"], payload.get("policy", {}), int(payload.get("ttl_seconds", 300)))
    upsert_agent_state(
        agent_id,
        cache.state.degraded,
        cache.state.heartbeat_failures,
        snapshot.version,
        snapshot.expires_at,
        snapshot.signature,
        snapshot.policy,
    )
    return jsonify({"version": snapshot.version, "expires_at": snapshot.expires_at.isoformat()})


@app.route("/v1/agents/<agent_id>/heartbeat", methods=["POST"])
def agent_heartbeat(agent_id: str):
    payload = request.json or {}
    cache = _agent_cache(agent_id)
    cache.on_heartbeat_result(bool(payload.get("ok", True)))
    snap = cache.snapshot
    upsert_agent_state(
        agent_id,
        cache.state.degraded,
        cache.state.heartbeat_failures,
        snap.version if snap else None,
        snap.expires_at if snap else None,
        snap.signature if snap else None,
        snap.policy if snap else None,
    )
    return jsonify({"degraded": cache.state.degraded, "heartbeat_failures": cache.state.heartbeat_failures})


@app.route("/v1/agents/<agent_id>/authorize", methods=["POST"])
def agent_authorize(agent_id: str):
    payload = request.json or {}
    cache = _agent_cache(agent_id)
    allowed = cache.allow_task(payload.get("risk_level", "low"), bool(payload.get("authorized", True)))
    return jsonify({"allowed": allowed, "degraded": cache.state.degraded})


@app.route("/v1/agents/<agent_id>/backfill", methods=["POST"])
def agent_backfill(agent_id: str):
    payload = request.json or {}
    events = payload.get("events", [])
    result = save_agent_backfill(agent_id, events)
    return jsonify(result)


@app.route("/v1/agents/<agent_id>/state", methods=["GET"])
def agent_state(agent_id: str):
    row = get_agent_state(agent_id)
    return jsonify(row or {})


@app.route("/v1/audit/events", methods=["POST"])
def audit_events():
    payload = request.json or {}
    missing = _required(payload, ("tenant_id", "sandbox_id", "event_type"))
    if missing:
        return missing
    try:
        event_id = _emit_audit(payload)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({"inserted": True, "event_id": event_id})


if __name__ == "__main__":
    ensure_schema()
    app.run(host="0.0.0.0", port=int(os.environ.get("CONTROL_PLANE_PORT", "8090")))
