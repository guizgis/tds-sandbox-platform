"""Domain contracts for control-plane split services."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional


@dataclass(frozen=True)
class ServiceBoundary:
    name: str
    responsibilities: List[str]
    apis: List[str]


SERVICE_BOUNDARIES = {
    "orchestration": ServiceBoundary(
        name="orchestration",
        responsibilities=["sandbox lifecycle", "federated dispatch", "task state"],
        apis=["/v1/sandboxes", "/v1/tasks", "/v1/federated-tasks"],
    ),
    "policy": ServiceBoundary(
        name="policy",
        responsibilities=["decision", "simulation", "policy versions"],
        apis=["/v1/policies/evaluate", "/v1/policies/simulations"],
    ),
    "audit": ServiceBoundary(
        name="audit",
        responsibilities=["immutable events", "lineage", "proofs"],
        apis=["/v1/audit/events", "/v1/audit/lineage/{result_id}"],
    ),
    "metering": ServiceBoundary(
        name="metering",
        responsibilities=["usage events", "quota view", "billing view"],
        apis=["/v1/metering/events", "/v1/metering/billing"],
    ),
}


@dataclass
class EventEnvelope:
    topic: str
    idempotency_key: str
    ordering_key: str
    payload: Dict
    occurred_at: datetime = field(default_factory=datetime.utcnow)
    retry_count: int = 0


@dataclass
class MeteringEvent:
    event_id: str
    schema_version: str
    tenant_id: str
    task_id: str
    event_type: str
    occurred_at: datetime
    trace_id: str
    value: float = 0.0
    unit: str = "count"
    metadata: Optional[Dict] = None


def api_contract_snapshot() -> Dict[str, Dict[str, List[str]]]:
    """Used for task 1.1 contract output and regression checks."""
    return {
        k: {
            "responsibilities": v.responsibilities,
            "apis": v.apis,
        }
        for k, v in SERVICE_BOUNDARIES.items()
    }
