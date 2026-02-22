from __future__ import annotations

from copy import deepcopy

import pytest

import services.control_plane_api as api


@pytest.fixture()
def client(monkeypatch):
    runs = {}
    bindings = {}
    exports = {}
    exports_by_key = {}
    audits = {}

    def create_run(row):
        runs[row["run_id"]] = deepcopy(row)

    def update_run(row):
        runs[row["run_id"]] = deepcopy(row)

    def get_run(run_id):
        row = runs.get(run_id)
        return deepcopy(row) if row else None

    def list_runs(tenant_id=None, sandbox_id=None):
        out = []
        for row in runs.values():
            if tenant_id and row["tenant_id"] != tenant_id:
                continue
            if sandbox_id and row["sandbox_id"] != sandbox_id:
                continue
            out.append(deepcopy(row))
        return out

    def upsert_binding(binding):
        bindings[binding["dataset_id"]] = deepcopy(binding)

    def get_binding(dataset_id):
        row = bindings.get(dataset_id)
        return deepcopy(row) if row else None

    def create_export(row):
        exports[row["request_id"]] = deepcopy(row)
        exports_by_key[row["idempotency_key"]] = row["request_id"]

    def get_export(req_id):
        row = exports.get(req_id)
        return deepcopy(row) if row else None

    def get_export_key(key):
        req_id = exports_by_key.get(key)
        if not req_id:
            return None
        return deepcopy(exports[req_id])

    def update_export(row):
        exports[row["request_id"]] = deepcopy(row)

    def insert_audit(row):
        audits[row["event_id"]] = deepcopy(row)
        return True

    monkeypatch.setattr(api, "create_acceptance_run", create_run)
    monkeypatch.setattr(api, "update_acceptance_run", update_run)
    monkeypatch.setattr(api, "get_acceptance_run", get_run)
    monkeypatch.setattr(api, "list_acceptance_runs", list_runs)
    monkeypatch.setattr(api, "upsert_dataset_binding", upsert_binding)
    monkeypatch.setattr(api, "get_dataset_binding", get_binding)
    monkeypatch.setattr(api, "create_export_request", create_export)
    monkeypatch.setattr(api, "get_export_request", get_export)
    monkeypatch.setattr(api, "get_export_request_by_key", get_export_key)
    monkeypatch.setattr(api, "update_export_request", update_export)
    monkeypatch.setattr(api, "insert_audit_event", insert_audit)
    monkeypatch.setattr(api, "insert_metering_event", lambda *_args, **_kwargs: True)
    monkeypatch.setattr(api, "export_reconciliation_view", lambda tenant_id, sandbox_id=None: [])
    monkeypatch.setattr(api, "get_audit_event", lambda event_id: audits.get(event_id))
    monkeypatch.setattr(
        api,
        "list_audit_events_for_run",
        lambda run_id: [
            {
                "event_type": row["event_type"],
                "event_id": row["event_id"],
                "payload": row.get("payload", {}),
            }
            for row in audits.values()
            if (row.get("payload") or {}).get("acceptance_run_id") == run_id
        ],
    )

    with api.app.test_client() as test_client:
        yield test_client


def test_fullflow_happy_path(client):
    run_resp = client.post(
        "/v1/acceptance/runs",
        json={
            "tenant_id": "tenant-a",
            "sandbox_id": "sb-1",
            "environment_assertions": {"runtime": True, "network": True, "egress": True},
        },
    )
    assert run_resp.status_code == 201
    run = run_resp.get_json()
    run_id = run["run_id"]

    bind_seed = client.post(
        "/v1/datasets/bindings",
        json={"dataset_id": "dataset-1", "tenant_id": "tenant-a", "pvc_name": "pvc-dataset-1"},
    )
    assert bind_seed.status_code == 200

    precheck = client.post(
        "/v1/onboarding/precheck",
        json={
            "tenant_id": "tenant-a",
            "sandbox_id": "sb-1",
            "run_id": run_id,
            "dataset_id": "dataset-1",
            "policy_version": "v1",
            "input_hash": "h1",
        },
    )
    assert precheck.status_code == 200
    assert precheck.get_json()["ok"] is True

    bind = client.post(
        "/v1/onboarding/bind",
        json={
            "tenant_id": "tenant-a",
            "sandbox_id": "sb-1",
            "run_id": run_id,
            "dataset_id": "dataset-1",
            "policy_version": "v1",
            "input_hash": "h1",
        },
    )
    assert bind.status_code == 200

    dev = client.post(
        "/v1/development/complete",
        json={
            "tenant_id": "tenant-a",
            "sandbox_id": "sb-1",
            "run_id": run_id,
            "policy_version": "v1",
            "input_hash": "h1",
            "units": 2,
        },
    )
    assert dev.status_code == 200

    export_req = client.post(
        "/v1/exports/requests",
        json={
            "tenant_id": "tenant-a",
            "sandbox_id": "sb-1",
            "run_id": run_id,
            "policy_version": "v1",
            "input_hash": "h1",
            "idempotency_key": f"{run_id}-e1",
        },
    )
    assert export_req.status_code == 201
    request_id = export_req.get_json()["request"]["request_id"]

    approve = client.post(
        f"/v1/exports/requests/{request_id}/approve",
        json={
            "tenant_id": "tenant-a",
            "sandbox_id": "sb-1",
            "policy_version": "v1",
            "input_hash": "h1",
            "approval_ref": "APR-1",
        },
    )
    assert approve.status_code == 200

    execute = client.post(
        "/v1/exports/execute",
        json={"request_id": request_id, "policy_version": "v1", "input_hash": "h1"},
    )
    assert execute.status_code == 200
    assert execute.get_json()["status"] == "succeeded"

    run_state = client.get(f"/v1/acceptance/runs/{run_id}")
    assert run_state.status_code == 200
    assert run_state.get_json()["gate_status"] == "ready"


def test_policy_trace_and_transition_failures(client):
    run_resp = client.post(
        "/v1/acceptance/runs",
        json={"tenant_id": "tenant-a", "sandbox_id": "sb-2", "environment_assertions": {"runtime": True, "network": True, "egress": True}},
    )
    run_id = run_resp.get_json()["run_id"]

    missing_trace = client.post(
        "/v1/onboarding/precheck",
        json={"tenant_id": "tenant-a", "sandbox_id": "sb-2", "run_id": run_id, "dataset_id": "d1"},
    )
    assert missing_trace.status_code == 400
    assert "policy trace fields required" in missing_trace.get_json()["error"]

    force_transition = client.post(
        f"/v1/acceptance/runs/{run_id}/stage",
        json={"stage": "export_completed", "state": "succeeded"},
    )
    assert force_transition.status_code == 409
    assert "dependency not satisfied" in force_transition.get_json()["reason"]
