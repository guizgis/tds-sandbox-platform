from services.control_plane.agent_resilience import PolicySnapshotCache, validate_backfill_batch


def test_signature_and_ttl_validation():
    cache = PolicySnapshotCache("secret")
    snapshot = cache.load_snapshot("v1", {"allow": True}, ttl_seconds=60)
    assert cache.verify_snapshot(snapshot)


def test_degraded_mode_blocks_high_risk():
    cache = PolicySnapshotCache("secret", heartbeat_failure_threshold=2)
    cache.load_snapshot("v1", {"allow": True}, ttl_seconds=60)
    cache.on_heartbeat_result(False)
    cache.on_heartbeat_result(False)
    assert cache.state.degraded
    assert not cache.allow_task("high", authorized=True)
    assert cache.allow_task("low", authorized=True)


def test_idempotent_backfill_and_duplicate_count():
    cache = PolicySnapshotCache("secret")
    cache.append_audit({"event_id": "a1"})
    cache.append_audit({"event_id": "a1"})
    events = cache.drain_backfill()
    accepted, duplicates = validate_backfill_batch(events + [{"event_id": "a1"}])
    assert accepted >= 1
    assert duplicates >= 1
