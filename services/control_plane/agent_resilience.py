"""Signed policy snapshot cache, degraded mode and idempotent backfill."""

from __future__ import annotations

import hashlib
import hmac
import json
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Dict, List, Tuple


@dataclass
class PolicySnapshot:
    version: str
    policy: Dict
    expires_at: datetime
    signature: str


@dataclass
class AgentState:
    degraded: bool = False
    heartbeat_failures: int = 0
    pending_backfill: List[Dict] = field(default_factory=list)


class PolicySnapshotCache:
    def __init__(self, signing_secret: str, heartbeat_failure_threshold: int = 3):
        self.signing_secret = signing_secret.encode("utf-8")
        self.snapshot: PolicySnapshot | None = None
        self.state = AgentState()
        self.backfill_seen = set()
        self.heartbeat_failure_threshold = heartbeat_failure_threshold

    def sign_payload(self, version: str, policy: Dict, expires_at: datetime) -> str:
        payload = json.dumps(
            {"version": version, "policy": policy, "expires_at": expires_at.isoformat()},
            sort_keys=True,
        ).encode("utf-8")
        return hmac.new(self.signing_secret, payload, hashlib.sha256).hexdigest()

    def load_snapshot(self, version: str, policy: Dict, ttl_seconds: int) -> PolicySnapshot:
        expires_at = datetime.utcnow() + timedelta(seconds=ttl_seconds)
        signature = self.sign_payload(version, policy, expires_at)
        self.snapshot = PolicySnapshot(version=version, policy=policy, expires_at=expires_at, signature=signature)
        return self.snapshot

    def verify_snapshot(self, snapshot: PolicySnapshot | None = None) -> bool:
        snapshot = snapshot or self.snapshot
        if snapshot is None:
            return False
        if snapshot.expires_at <= datetime.utcnow():
            return False
        expected = self.sign_payload(snapshot.version, snapshot.policy, snapshot.expires_at)
        return hmac.compare_digest(snapshot.signature, expected)

    def on_heartbeat_result(self, ok: bool) -> None:
        if ok:
            self.state.heartbeat_failures = 0
            self.state.degraded = False
            return
        self.state.heartbeat_failures += 1
        if self.state.heartbeat_failures >= self.heartbeat_failure_threshold:
            self.state.degraded = True

    def allow_task(self, risk_level: str, authorized: bool) -> bool:
        if not authorized:
            return False
        if self.state.degraded and risk_level.lower() == "high":
            return False
        return self.verify_snapshot()

    def append_audit(self, event: Dict) -> None:
        self.state.pending_backfill.append(event)

    def drain_backfill(self) -> List[Dict]:
        # Idempotent by event_id
        flushed: List[Dict] = []
        for event in self.state.pending_backfill:
            eid = event.get("event_id")
            if eid in self.backfill_seen:
                continue
            self.backfill_seen.add(eid)
            flushed.append(event)
        self.state.pending_backfill = []
        return flushed


def validate_backfill_batch(events: List[Dict]) -> Tuple[int, int]:
    seen = set()
    accepted = 0
    duplicates = 0
    for event in events:
        eid = event.get("event_id")
        if eid in seen:
            duplicates += 1
            continue
        seen.add(eid)
        accepted += 1
    return accepted, duplicates
