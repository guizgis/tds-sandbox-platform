"""PostgreSQL storage for control-plane governance APIs."""

from __future__ import annotations

import json
import os
from contextlib import contextmanager
from dataclasses import asdict
from datetime import datetime, timezone
from typing import Dict, Iterable, List, Optional

import psycopg
from psycopg.rows import dict_row

from services.control_plane.contracts import MeteringEvent


DB_HOST = os.environ.get("TDS_DB_HOST", "172.16.0.212")
DB_PORT = int(os.environ.get("TDS_DB_PORT", "5432"))
DB_USER = os.environ.get("TDS_DB_USER", "sde")
DB_PASSWORD = os.environ.get("TDS_DB_PASSWORD", "sde")
DB_NAME = os.environ.get("TDS_DB_NAME", "tds_control_plane")
DB_SCHEMA = os.environ.get("TDS_DB_SCHEMA", "control_plane")


def _dsn(dbname: str) -> str:
    return (
        f"host={DB_HOST} port={DB_PORT} user={DB_USER} "
        f"password={DB_PASSWORD} dbname={dbname}"
    )


def ensure_database() -> None:
    with psycopg.connect(_dsn("postgres"), autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname=%s", (DB_NAME,))
            if cur.fetchone() is None:
                cur.execute(f"CREATE DATABASE {DB_NAME}")


def ensure_schema() -> None:
    ensure_database()
    with psycopg.connect(_dsn(DB_NAME), autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute(f"CREATE SCHEMA IF NOT EXISTS {DB_SCHEMA}")
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.policy_simulations (
                    simulation_id TEXT PRIMARY KEY,
                    policy_version TEXT NOT NULL,
                    state TEXT NOT NULL,
                    coverage DOUBLE PRECISION NOT NULL,
                    false_block_rate DOUBLE PRECISION NOT NULL,
                    hit_rate DOUBLE PRECISION NOT NULL,
                    reject_rate DOUBLE PRECISION NOT NULL,
                    impacted_jobs INTEGER NOT NULL,
                    gate_min_coverage DOUBLE PRECISION NOT NULL,
                    gate_max_false_block_rate DOUBLE PRECISION NOT NULL,
                    approved BOOLEAN NOT NULL DEFAULT FALSE,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.slo_configs (
                    tenant_id TEXT PRIMARY KEY,
                    startup_latency_p95_ms INTEGER NOT NULL,
                    job_success_rate DOUBLE PRECISION NOT NULL,
                    audit_integrity_rate DOUBLE PRECISION NOT NULL,
                    windows TEXT[] NOT NULL,
                    continuous_breach_threshold INTEGER NOT NULL,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.metering_events (
                    event_id TEXT PRIMARY KEY,
                    schema_version TEXT NOT NULL,
                    tenant_id TEXT NOT NULL,
                    task_id TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    occurred_at TIMESTAMPTZ NOT NULL,
                    trace_id TEXT NOT NULL,
                    value DOUBLE PRECISION NOT NULL,
                    unit TEXT NOT NULL,
                    metadata JSON
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.aggregation_config (
                    id INTEGER PRIMARY KEY,
                    aggregation_version TEXT NOT NULL
                )
                """
            )
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.aggregation_config (id, aggregation_version)
                SELECT 1, 'v1'
                WHERE NOT EXISTS (
                    SELECT 1 FROM {DB_SCHEMA}.aggregation_config WHERE id = 1
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.scheduler_tenant_state (
                    tenant_id TEXT PRIMARY KEY,
                    preemption_share DOUBLE PRECISION NOT NULL DEFAULT 0,
                    running_slots INTEGER NOT NULL DEFAULT 0,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.agent_state (
                    agent_id TEXT PRIMARY KEY,
                    degraded BOOLEAN NOT NULL DEFAULT FALSE,
                    heartbeat_failures INTEGER NOT NULL DEFAULT 0,
                    snapshot_version TEXT,
                    snapshot_expires_at TIMESTAMPTZ,
                    snapshot_signature TEXT,
                    snapshot_policy JSON,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.agent_backfill_events (
                    agent_id TEXT NOT NULL,
                    event_id TEXT NOT NULL,
                    payload JSON NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    PRIMARY KEY(agent_id, event_id)
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.audit_events (
                    event_id TEXT PRIMARY KEY,
                    tenant_id TEXT NOT NULL,
                    sandbox_id TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    occurred_at TIMESTAMPTZ NOT NULL,
                    policy_version TEXT,
                    input_hash TEXT,
                    payload JSON
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.acceptance_runs (
                    run_id TEXT PRIMARY KEY,
                    tenant_id TEXT NOT NULL,
                    sandbox_id TEXT NOT NULL,
                    status TEXT NOT NULL,
                    gate_status TEXT NOT NULL,
                    stages JSON NOT NULL,
                    criteria_unmet JSON NOT NULL,
                    reconciliation_needed BOOLEAN NOT NULL DEFAULT FALSE,
                    reconciliation_notes JSON NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.dataset_bindings (
                    dataset_id TEXT PRIMARY KEY,
                    tenant_id TEXT NOT NULL,
                    pvc_name TEXT NOT NULL,
                    bound_sandbox_id TEXT,
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {DB_SCHEMA}.export_requests (
                    request_id TEXT PRIMARY KEY,
                    tenant_id TEXT NOT NULL,
                    sandbox_id TEXT NOT NULL,
                    run_id TEXT NOT NULL,
                    idempotency_key TEXT NOT NULL UNIQUE,
                    approval_ref TEXT,
                    status TEXT NOT NULL,
                    retry_count INTEGER NOT NULL DEFAULT 0,
                    max_retries INTEGER NOT NULL DEFAULT 3,
                    execution_receipt_id TEXT,
                    failure_reason TEXT,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )


@contextmanager
def db_cursor():
    conn = psycopg.connect(_dsn(DB_NAME), row_factory=dict_row)
    try:
        with conn:
            with conn.cursor() as cur:
                yield cur
    finally:
        conn.close()


def save_simulation(row: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.policy_simulations SET
                policy_version = %(policy_version)s,
                state = %(state)s,
                coverage = %(coverage)s,
                false_block_rate = %(false_block_rate)s,
                hit_rate = %(hit_rate)s,
                reject_rate = %(reject_rate)s,
                impacted_jobs = %(impacted_jobs)s,
                gate_min_coverage = %(gate_min_coverage)s,
                gate_max_false_block_rate = %(gate_max_false_block_rate)s,
                approved = %(approved)s
            WHERE simulation_id = %(simulation_id)s
            """,
            row,
        )
        if cur.rowcount == 0:
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.policy_simulations (
                    simulation_id, policy_version, state, coverage, false_block_rate,
                    hit_rate, reject_rate, impacted_jobs, gate_min_coverage,
                    gate_max_false_block_rate, approved
                ) VALUES (
                    %(simulation_id)s, %(policy_version)s, %(state)s, %(coverage)s,
                    %(false_block_rate)s, %(hit_rate)s, %(reject_rate)s,
                    %(impacted_jobs)s, %(gate_min_coverage)s,
                    %(gate_max_false_block_rate)s, %(approved)s
                )
                """,
                row,
            )


def list_simulations() -> List[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.policy_simulations ORDER BY created_at DESC LIMIT 200"
        )
        return list(cur.fetchall())


def get_simulation(simulation_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.policy_simulations WHERE simulation_id=%s",
            (simulation_id,),
        )
        return cur.fetchone()


def upsert_slo_config(config: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.slo_configs SET
                startup_latency_p95_ms = %(startup_latency_p95_ms)s,
                job_success_rate = %(job_success_rate)s,
                audit_integrity_rate = %(audit_integrity_rate)s,
                windows = %(windows)s,
                continuous_breach_threshold = %(continuous_breach_threshold)s,
                updated_at = NOW()
            WHERE tenant_id = %(tenant_id)s
            """,
            config,
        )
        if cur.rowcount == 0:
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.slo_configs (
                    tenant_id, startup_latency_p95_ms, job_success_rate,
                    audit_integrity_rate, windows, continuous_breach_threshold
                ) VALUES (
                    %(tenant_id)s, %(startup_latency_p95_ms)s, %(job_success_rate)s,
                    %(audit_integrity_rate)s, %(windows)s, %(continuous_breach_threshold)s
                )
                """,
                config,
            )


def get_slo_config(tenant_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(f"SELECT * FROM {DB_SCHEMA}.slo_configs WHERE tenant_id=%s", (tenant_id,))
        return cur.fetchone()


def list_slo_configs() -> List[Dict]:
    with db_cursor() as cur:
        cur.execute(f"SELECT * FROM {DB_SCHEMA}.slo_configs ORDER BY updated_at DESC")
        return list(cur.fetchall())


def insert_metering_event(event: MeteringEvent) -> bool:
    row = asdict(event)
    if isinstance(row.get("metadata"), dict):
        row["metadata"] = json.dumps(row["metadata"])
    with db_cursor() as cur:
        cur.execute(
            f"SELECT 1 FROM {DB_SCHEMA}.metering_events WHERE event_id=%s",
            (row["event_id"],),
        )
        if cur.fetchone():
            return False
        cur.execute(
            f"""
            INSERT INTO {DB_SCHEMA}.metering_events (
                event_id, schema_version, tenant_id, task_id, event_type,
                occurred_at, trace_id, value, unit, metadata
            ) VALUES (
                %(event_id)s, %(schema_version)s, %(tenant_id)s, %(task_id)s,
                %(event_type)s, %(occurred_at)s, %(trace_id)s,
                %(value)s, %(unit)s, %(metadata)s
            )
            """,
            row,
        )
        return cur.rowcount > 0


def get_aggregation_version() -> str:
    with db_cursor() as cur:
        cur.execute(f"SELECT aggregation_version FROM {DB_SCHEMA}.aggregation_config WHERE id=1")
        row = cur.fetchone()
        return row["aggregation_version"]


def set_aggregation_version(version: str) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"UPDATE {DB_SCHEMA}.aggregation_config SET aggregation_version=%s WHERE id=1",
            (version,),
        )


def metering_quota_view(tenant_id: Optional[str] = None) -> List[Dict]:
    with db_cursor() as cur:
        if tenant_id:
            cur.execute(
                f"""
                SELECT tenant_id, event_type, SUM(value) AS total
                FROM {DB_SCHEMA}.metering_events
                WHERE tenant_id=%s
                GROUP BY tenant_id, event_type
                ORDER BY event_type
                """,
                (tenant_id,),
            )
        else:
            cur.execute(
                f"""
                SELECT tenant_id, event_type, SUM(value) AS total
                FROM {DB_SCHEMA}.metering_events
                GROUP BY tenant_id, event_type
                ORDER BY tenant_id, event_type
                """
            )
        return list(cur.fetchall())


def metering_billing_view(tenant_id: str, period: str) -> Dict:
    with db_cursor() as cur:
        cur.execute(
            f"""
            SELECT event_id, task_id, event_type, occurred_at, value
            FROM {DB_SCHEMA}.metering_events
            WHERE tenant_id=%s AND to_char(occurred_at, 'YYYY-MM')=%s
            ORDER BY occurred_at
            """,
            (tenant_id, period),
        )
        rows = list(cur.fetchall())
        total = sum(float(r["value"]) for r in rows)
        return {
            "tenant_id": tenant_id,
            "period": period,
            "aggregation_version": get_aggregation_version(),
            "total_value": total,
            "records": rows,
        }


def upsert_scheduler_state(tenant_id: str, preemption_share: float, running_slots: int) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.scheduler_tenant_state SET
                preemption_share = %s,
                running_slots = %s,
                updated_at = NOW()
            WHERE tenant_id = %s
            """,
            (preemption_share, running_slots, tenant_id),
        )
        if cur.rowcount == 0:
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.scheduler_tenant_state (tenant_id, preemption_share, running_slots)
                VALUES (%s, %s, %s)
                """,
                (tenant_id, preemption_share, running_slots),
            )


def get_scheduler_state(tenant_id: str) -> Dict:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.scheduler_tenant_state WHERE tenant_id=%s",
            (tenant_id,),
        )
        row = cur.fetchone()
        if row:
            return row
        return {"tenant_id": tenant_id, "preemption_share": 0.0, "running_slots": 0}


def upsert_agent_state(
    agent_id: str,
    degraded: bool,
    heartbeat_failures: int,
    snapshot_version: Optional[str],
    snapshot_expires_at: Optional[datetime],
    snapshot_signature: Optional[str],
    snapshot_policy: Optional[Dict],
) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.agent_state SET
                degraded = %s,
                heartbeat_failures = %s,
                snapshot_version = %s,
                snapshot_expires_at = %s,
                snapshot_signature = %s,
                snapshot_policy = %s,
                updated_at = NOW()
            WHERE agent_id = %s
            """,
            (
                degraded,
                heartbeat_failures,
                snapshot_version,
                snapshot_expires_at,
                snapshot_signature,
                json.dumps(snapshot_policy) if snapshot_policy is not None else None,
                agent_id,
            ),
        )
        if cur.rowcount == 0:
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.agent_state (
                    agent_id, degraded, heartbeat_failures, snapshot_version,
                    snapshot_expires_at, snapshot_signature, snapshot_policy
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    agent_id,
                    degraded,
                    heartbeat_failures,
                    snapshot_version,
                    snapshot_expires_at,
                    snapshot_signature,
                    json.dumps(snapshot_policy) if snapshot_policy is not None else None,
                ),
            )


def get_agent_state(agent_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(f"SELECT * FROM {DB_SCHEMA}.agent_state WHERE agent_id=%s", (agent_id,))
        return cur.fetchone()


def save_agent_backfill(agent_id: str, events: Iterable[Dict]) -> Dict:
    accepted = 0
    duplicated = 0
    with db_cursor() as cur:
        for event in events:
            event_id = event.get("event_id")
            if not event_id:
                continue
            cur.execute(
                f"SELECT 1 FROM {DB_SCHEMA}.agent_backfill_events WHERE agent_id=%s AND event_id=%s",
                (agent_id, event_id),
            )
            if cur.fetchone():
                duplicated += 1
                continue
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.agent_backfill_events (agent_id, event_id, payload)
                VALUES (%s, %s, %s)
                """,
                (agent_id, event_id, json.dumps(event)),
            )
            accepted += 1
    return {"accepted": accepted, "duplicates": duplicated}


def insert_audit_event(event: Dict) -> bool:
    payload = event.get("payload")
    if isinstance(payload, dict):
        event = {**event, "payload": json.dumps(payload)}
    with db_cursor() as cur:
        cur.execute(
            f"SELECT 1 FROM {DB_SCHEMA}.audit_events WHERE event_id=%s",
            (event["event_id"],),
        )
        if cur.fetchone():
            return False
        cur.execute(
            f"""
            INSERT INTO {DB_SCHEMA}.audit_events (
                event_id, tenant_id, sandbox_id, event_type, occurred_at, policy_version, input_hash, payload
            ) VALUES (
                %(event_id)s, %(tenant_id)s, %(sandbox_id)s, %(event_type)s,
                %(occurred_at)s, %(policy_version)s, %(input_hash)s, %(payload)s
            )
            """,
            event,
        )
        return cur.rowcount > 0


def create_acceptance_run(run: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            INSERT INTO {DB_SCHEMA}.acceptance_runs (
                run_id, tenant_id, sandbox_id, status, gate_status, stages, criteria_unmet,
                reconciliation_needed, reconciliation_notes
            ) VALUES (
                %(run_id)s, %(tenant_id)s, %(sandbox_id)s, %(status)s, %(gate_status)s,
                %(stages)s, %(criteria_unmet)s, %(reconciliation_needed)s, %(reconciliation_notes)s
            )
            """,
            {
                **run,
                "stages": json.dumps(run["stages"]),
                "criteria_unmet": json.dumps(run.get("criteria_unmet", [])),
                "reconciliation_notes": json.dumps(run.get("reconciliation_notes", [])),
            },
        )


def update_acceptance_run(run: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.acceptance_runs SET
                status = %(status)s,
                gate_status = %(gate_status)s,
                stages = %(stages)s,
                criteria_unmet = %(criteria_unmet)s,
                reconciliation_needed = %(reconciliation_needed)s,
                reconciliation_notes = %(reconciliation_notes)s,
                updated_at = NOW()
            WHERE run_id = %(run_id)s
            """,
            {
                **run,
                "stages": json.dumps(run["stages"]),
                "criteria_unmet": json.dumps(run.get("criteria_unmet", [])),
                "reconciliation_notes": json.dumps(run.get("reconciliation_notes", [])),
            },
        )


def get_acceptance_run(run_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.acceptance_runs WHERE run_id=%s",
            (run_id,),
        )
        row = cur.fetchone()
        if row is None:
            return None
        row["stages"] = _to_json_dict(row.get("stages"), default={})
        row["criteria_unmet"] = _to_json_list(row.get("criteria_unmet"))
        row["reconciliation_notes"] = _to_json_list(row.get("reconciliation_notes"))
        return row


def list_acceptance_runs(tenant_id: Optional[str], sandbox_id: Optional[str]) -> List[Dict]:
    with db_cursor() as cur:
        if tenant_id and sandbox_id:
            cur.execute(
                f"""
                SELECT * FROM {DB_SCHEMA}.acceptance_runs
                WHERE tenant_id=%s AND sandbox_id=%s
                ORDER BY updated_at DESC
                LIMIT 100
                """,
                (tenant_id, sandbox_id),
            )
        elif tenant_id:
            cur.execute(
                f"""
                SELECT * FROM {DB_SCHEMA}.acceptance_runs
                WHERE tenant_id=%s
                ORDER BY updated_at DESC
                LIMIT 100
                """,
                (tenant_id,),
            )
        elif sandbox_id:
            cur.execute(
                f"""
                SELECT * FROM {DB_SCHEMA}.acceptance_runs
                WHERE sandbox_id=%s
                ORDER BY updated_at DESC
                LIMIT 100
                """,
                (sandbox_id,),
            )
        else:
            cur.execute(
                f"""
                SELECT * FROM {DB_SCHEMA}.acceptance_runs
                ORDER BY updated_at DESC
                LIMIT 100
                """
            )
        rows = list(cur.fetchall())
        for row in rows:
            row["stages"] = _to_json_dict(row.get("stages"), default={})
            row["criteria_unmet"] = _to_json_list(row.get("criteria_unmet"))
            row["reconciliation_notes"] = _to_json_list(row.get("reconciliation_notes"))
        return rows


def upsert_dataset_binding(binding: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.dataset_bindings SET
                tenant_id = %(tenant_id)s,
                pvc_name = %(pvc_name)s,
                bound_sandbox_id = %(bound_sandbox_id)s,
                updated_at = NOW()
            WHERE dataset_id = %(dataset_id)s
            """,
            binding,
        )
        if cur.rowcount == 0:
            cur.execute(
                f"""
                INSERT INTO {DB_SCHEMA}.dataset_bindings (
                    dataset_id, tenant_id, pvc_name, bound_sandbox_id
                ) VALUES (
                    %(dataset_id)s, %(tenant_id)s, %(pvc_name)s, %(bound_sandbox_id)s
                )
                """,
                binding,
            )


def get_dataset_binding(dataset_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.dataset_bindings WHERE dataset_id=%s",
            (dataset_id,),
        )
        return cur.fetchone()


def create_export_request(row: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            INSERT INTO {DB_SCHEMA}.export_requests (
                request_id, tenant_id, sandbox_id, run_id, idempotency_key,
                approval_ref, status, retry_count, max_retries, execution_receipt_id, failure_reason
            ) VALUES (
                %(request_id)s, %(tenant_id)s, %(sandbox_id)s, %(run_id)s, %(idempotency_key)s,
                %(approval_ref)s, %(status)s, %(retry_count)s, %(max_retries)s, %(execution_receipt_id)s, %(failure_reason)s
            )
            """,
            row,
        )


def update_export_request(row: Dict) -> None:
    with db_cursor() as cur:
        cur.execute(
            f"""
            UPDATE {DB_SCHEMA}.export_requests SET
                approval_ref = %(approval_ref)s,
                status = %(status)s,
                retry_count = %(retry_count)s,
                max_retries = %(max_retries)s,
                execution_receipt_id = %(execution_receipt_id)s,
                failure_reason = %(failure_reason)s,
                updated_at = NOW()
            WHERE request_id = %(request_id)s
            """,
            row,
        )


def get_export_request(request_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.export_requests WHERE request_id=%s",
            (request_id,),
        )
        return cur.fetchone()


def get_export_request_by_key(idempotency_key: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.export_requests WHERE idempotency_key=%s",
            (idempotency_key,),
        )
        return cur.fetchone()


def get_audit_event(event_id: str) -> Optional[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"SELECT * FROM {DB_SCHEMA}.audit_events WHERE event_id=%s",
            (event_id,),
        )
        row = cur.fetchone()
        if row is None:
            return None
        row["payload"] = _to_json_dict(row.get("payload"), default={})
        return row


def list_audit_events_for_run(run_id: str) -> List[Dict]:
    with db_cursor() as cur:
        cur.execute(
            f"""
            SELECT * FROM {DB_SCHEMA}.audit_events
            WHERE payload->>'acceptance_run_id' = %s
            ORDER BY occurred_at
            """,
            (run_id,),
        )
        rows = list(cur.fetchall())
        for row in rows:
            row["payload"] = _to_json_dict(row.get("payload"), default={})
        return rows


def export_reconciliation_view(tenant_id: str, sandbox_id: Optional[str]) -> List[Dict]:
    with db_cursor() as cur:
        if sandbox_id:
            cur.execute(
                f"""
                SELECT m.event_id, m.tenant_id, m.task_id, m.value, m.occurred_at,
                       m.metadata->>'approval_ref' AS approval_ref,
                       m.metadata->>'execution_receipt_id' AS execution_receipt_id,
                       m.metadata->>'sandbox_id' AS sandbox_id
                FROM {DB_SCHEMA}.metering_events m
                WHERE m.tenant_id=%s
                  AND m.event_type='result_export_ops'
                  AND m.metadata->>'sandbox_id'=%s
                ORDER BY m.occurred_at DESC
                LIMIT 200
                """,
                (tenant_id, sandbox_id),
            )
        else:
            cur.execute(
                f"""
                SELECT m.event_id, m.tenant_id, m.task_id, m.value, m.occurred_at,
                       m.metadata->>'approval_ref' AS approval_ref,
                       m.metadata->>'execution_receipt_id' AS execution_receipt_id,
                       m.metadata->>'sandbox_id' AS sandbox_id
                FROM {DB_SCHEMA}.metering_events m
                WHERE m.tenant_id=%s
                  AND m.event_type='result_export_ops'
                ORDER BY m.occurred_at DESC
                LIMIT 200
                """,
                (tenant_id,),
            )
        return list(cur.fetchall())


def _to_json_dict(value: object, default: Dict) -> Dict:
    if value is None:
        return default
    if isinstance(value, dict):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            return default
    return default


def _to_json_list(value: object) -> List:
    if value is None:
        return []
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
            if isinstance(parsed, list):
                return parsed
        except json.JSONDecodeError:
            return []
    return []
