# Acceptance Checklist

## SLO Stability
- [ ] warm-hit startup P95 <= 30s
- [ ] tenant SLO breach alerts trigger within configured windows

## Isolation & Egress
- [ ] sandbox namespaces have default-deny NetworkPolicy applied
- [ ] sandbox pods run with correct RuntimeClass (DEV=gVisor, RUN=Kata)
- [ ] egress traffic only allowed via egress proxy with allowlist

## Metering Consistency
- [ ] required fields validation enforced on metering ingest
- [ ] duplicate event dedupe works by event_id
- [ ] billing view includes aggregation_version

## Audit Integrity
- [ ] audit-event stream has no missing sequence for sampled task_id
- [ ] backfill events are idempotent after reconnect
- [ ] policy decisions are recorded with tenant_id and sandbox_id

## Event Idempotency
- [ ] duplicate idempotency_key does not apply state twice
- [ ] out-of-order task events are reordered before commit
- [ ] dead-letter routing triggers after retry limit
