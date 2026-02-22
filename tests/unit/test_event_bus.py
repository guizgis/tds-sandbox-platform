from datetime import datetime

from services.control_plane.contracts import EventEnvelope
from services.control_plane.event_bus import InMemoryEventBus


def test_retry_and_dead_letter_routing():
    bus = InMemoryEventBus(max_retries=1)

    def always_fail(_):
        raise RuntimeError("fail")

    bus.subscribe("audit-event", always_fail)
    bus.publish(
        EventEnvelope(
            topic="audit-event",
            idempotency_key="e1",
            ordering_key="task-1:1",
            payload={"x": 1},
            occurred_at=datetime.utcnow(),
        )
    )

    result = bus.drain("audit-event")
    assert result.dead_lettered == 1
    assert len(bus.dead_letters["audit-event"]) == 1


def test_dedup_and_ordering():
    bus = InMemoryEventBus(max_retries=2)
    seen = []

    def collect(event):
        seen.append(event.payload["seq"])

    bus.subscribe("task-state", collect)
    bus.publish(EventEnvelope("task-state", "dup", "task-1:1", {"seq": 1}))
    bus.publish(EventEnvelope("task-state", "dup", "task-1:1", {"seq": 1}))
    bus.publish(EventEnvelope("task-state", "e3", "task-1:3", {"seq": 3}))
    bus.publish(EventEnvelope("task-state", "e2", "task-1:2", {"seq": 2}))

    result = bus.drain("task-state")
    assert result.duplicated >= 1
    assert seen == [1, 2, 3]
