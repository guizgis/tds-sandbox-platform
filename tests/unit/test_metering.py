from datetime import datetime

from services.control_plane.metering import MeteringStore, make_metering_event


def test_required_fields_and_dedupe():
    store = MeteringStore()
    event = make_metering_event(
        event_id="e1",
        schema_version="v1",
        tenant_id="t1",
        task_id="task-1",
        event_type="cpu_seconds",
        trace_id="trace-1",
        occurred_at=datetime(2026, 2, 1),
        value=10,
    )
    assert store.append(event)
    assert not store.append(event)
    assert store.duplicate_count == 1


def test_billing_has_aggregation_version():
    store = MeteringStore()
    store.set_aggregation_version("v2")
    store.append(
        make_metering_event(
            event_id="e2",
            schema_version="v1",
            tenant_id="tenant-a",
            task_id="task-1",
            event_type="gpu_seconds",
            trace_id="trace-2",
            occurred_at=datetime(2026, 2, 1),
            value=5,
        )
    )
    bill = store.billing_view("tenant-a", "2026-02")
    assert bill["aggregation_version"] == "v2"
