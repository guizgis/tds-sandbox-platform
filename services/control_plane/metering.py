"""Append-only metering stream with required fields, dedupe and versioned billing views."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import asdict
from datetime import datetime
from typing import Dict, List

from services.control_plane.contracts import MeteringEvent


REQUIRED_FIELDS = {
    "event_id",
    "schema_version",
    "tenant_id",
    "task_id",
    "event_type",
    "occurred_at",
    "trace_id",
}


class MeteringStore:
    def __init__(self):
        self._events: List[MeteringEvent] = []
        self._seen_ids = set()
        self.duplicate_count = 0
        self.aggregation_version = "v1"

    def append(self, event: MeteringEvent) -> bool:
        payload = asdict(event)
        missing = REQUIRED_FIELDS - payload.keys()
        if missing:
            raise ValueError(f"missing required fields: {sorted(missing)}")
        if event.event_id in self._seen_ids:
            self.duplicate_count += 1
            return False
        self._seen_ids.add(event.event_id)
        self._events.append(event)
        return True

    def quota_view(self) -> Dict[str, Dict[str, float]]:
        by_tenant = defaultdict(lambda: defaultdict(float))
        for e in self._events:
            by_tenant[e.tenant_id][e.event_type] += e.value
        return {tenant: dict(usage) for tenant, usage in by_tenant.items()}

    def billing_view(self, tenant_id: str, period_yyyy_mm: str) -> Dict:
        monthly_events = [
            e for e in self._events if e.tenant_id == tenant_id and e.occurred_at.strftime("%Y-%m") == period_yyyy_mm
        ]
        total = sum(e.value for e in monthly_events)
        return {
            "tenant_id": tenant_id,
            "period": period_yyyy_mm,
            "aggregation_version": self.aggregation_version,
            "total_value": total,
            "records": [
                {
                    "event_id": e.event_id,
                    "task_id": e.task_id,
                    "event_type": e.event_type,
                    "value": e.value,
                    "occurred_at": e.occurred_at.isoformat(),
                }
                for e in monthly_events
            ],
        }

    def set_aggregation_version(self, version: str) -> None:
        self.aggregation_version = version


def make_metering_event(**kwargs) -> MeteringEvent:
    if "occurred_at" not in kwargs:
        kwargs["occurred_at"] = datetime.utcnow()
    return MeteringEvent(**kwargs)
