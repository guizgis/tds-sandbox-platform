"""Scaffolded domain services for orchestration/policy/audit/metering."""

from __future__ import annotations

from dataclasses import asdict
from datetime import datetime
from typing import Dict, List

from services.control_plane.contracts import EventEnvelope, MeteringEvent
from services.control_plane.event_bus import InMemoryEventBus
from services.control_plane.middleware import trace_call


class OrchestrationService:
    def __init__(self, bus: InMemoryEventBus):
        self.bus = bus

    @trace_call("orchestration")
    def publish_task_state(self, task_id: str, seq: int, state: str) -> None:
        self.bus.publish(
            EventEnvelope(
                topic="task-state",
                idempotency_key=f"{task_id}-{state}-{seq}",
                ordering_key=f"{task_id}:{seq}",
                payload={"task_id": task_id, "state": state},
            )
        )


class PolicyService:
    @trace_call("policy")
    def evaluate(self, policy_version: str, attrs: Dict) -> Dict:
        allowed = attrs.get("purpose") != "forbidden"
        return {
            "decision": "ALLOW" if allowed else "DENY",
            "policy_version": policy_version,
            "evaluated_at": datetime.utcnow().isoformat(),
        }


class AuditService:
    def __init__(self):
        self.events: List[Dict] = []

    @trace_call("audit")
    def ingest(self, envelope: EventEnvelope) -> None:
        self.events.append(
            {
                "topic": envelope.topic,
                "ordering_key": envelope.ordering_key,
                "payload": envelope.payload,
                "occurred_at": envelope.occurred_at.isoformat(),
            }
        )


class MeteringService:
    def __init__(self):
        self.events: List[Dict] = []

    @trace_call("metering")
    def ingest(self, metering_event: MeteringEvent) -> None:
        self.events.append(asdict(metering_event))
