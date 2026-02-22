from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Dict

from flask import Flask, jsonify, request
from flask_cors import CORS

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
from services.control_plane_db import (
    ensure_schema,
    get_agent_state,
    get_scheduler_state,
    get_simulation,
    get_slo_config,
    insert_audit_event,
    insert_metering_event,
    list_simulations,
    list_slo_configs,
    metering_billing_view,
    metering_quota_view,
    save_agent_backfill,
    save_simulation,
    set_aggregation_version,
    upsert_agent_state,
    upsert_scheduler_state,
    upsert_slo_config,
)

app = Flask(__name__)
CORS(app)

# In-memory runtime state for scheduling and agent decisions.
SCHEDULER = TieredScheduler(warm_capacity=20, cold_capacity=100, config=SchedulerConfig())
AGENTS: Dict[str, PolicySnapshotCache] = {}


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@app.route("/v1/admin/init-db", methods=["POST"])
def init_db():
    ensure_schema()
    return jsonify({"status": "initialized"})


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
    event = {
        "event_id": payload.get("event_id") or str(uuid.uuid4()),
        "tenant_id": payload["tenant_id"],
        "sandbox_id": payload["sandbox_id"],
        "event_type": payload["event_type"],
        "occurred_at": datetime.fromisoformat(payload.get("occurred_at") or datetime.now(timezone.utc).isoformat()),
        "policy_version": payload.get("policy_version"),
        "input_hash": payload.get("input_hash"),
        "payload": payload.get("payload"),
    }
    inserted = insert_audit_event(event)
    return jsonify({"inserted": inserted, "event_id": event["event_id"]})


if __name__ == "__main__":
    ensure_schema()
    app.run(host="0.0.0.0", port=int(os.environ.get("CONTROL_PLANE_PORT", "8090")))
