"""In-memory event bus with retries, dedupe and DLQ semantics."""

from __future__ import annotations

from collections import defaultdict, deque
from dataclasses import dataclass
from typing import Callable, Deque, Dict, List, Set

from services.control_plane.contracts import EventEnvelope


TOPICS = ["task-state", "policy-decision", "audit-event", "metering-event"]


@dataclass
class DeliveryResult:
    delivered: int = 0
    duplicated: int = 0
    dead_lettered: int = 0


class InMemoryEventBus:
    def __init__(self, max_retries: int = 3):
        self.max_retries = max_retries
        self.queues: Dict[str, Deque[EventEnvelope]] = {topic: deque() for topic in TOPICS}
        self.dead_letters: Dict[str, List[EventEnvelope]] = defaultdict(list)
        self.handlers: Dict[str, List[Callable[[EventEnvelope], None]]] = defaultdict(list)
        self.idempotency_seen: Set[str] = set()
        self.last_order_seq: Dict[str, int] = defaultdict(int)

    def publish(self, event: EventEnvelope) -> bool:
        if event.topic not in self.queues:
            raise ValueError(f"unsupported topic: {event.topic}")
        if event.idempotency_key in self.idempotency_seen:
            return False
        self.queues[event.topic].append(event)
        return True

    def subscribe(self, topic: str, handler: Callable[[EventEnvelope], None]) -> None:
        self.handlers[topic].append(handler)

    def _extract_seq(self, ordering_key: str) -> int:
        # Convention: task_id:seq, used by task 1.4 ordering guarantees.
        parts = ordering_key.split(":")
        if len(parts) != 2:
            return 0
        try:
            return int(parts[1])
        except ValueError:
            return 0

    def drain(self, topic: str) -> DeliveryResult:
        result = DeliveryResult()
        queue = self.queues[topic]
        while queue:
            event = queue.popleft()

            if event.idempotency_key in self.idempotency_seen:
                result.duplicated += 1
                continue

            seq = self._extract_seq(event.ordering_key)
            stream_id = event.ordering_key.split(":")[0]
            if seq and seq != self.last_order_seq[stream_id] + 1:
                event.retry_count += 1
                if event.retry_count > self.max_retries:
                    self.dead_letters[topic].append(event)
                    result.dead_lettered += 1
                else:
                    queue.append(event)
                continue

            try:
                for handler in self.handlers.get(topic, []):
                    handler(event)
                self.idempotency_seen.add(event.idempotency_key)
                if seq:
                    self.last_order_seq[stream_id] = seq
                result.delivered += 1
            except Exception:
                event.retry_count += 1
                if event.retry_count > self.max_retries:
                    self.dead_letters[topic].append(event)
                    result.dead_lettered += 1
                else:
                    queue.append(event)

        return result
