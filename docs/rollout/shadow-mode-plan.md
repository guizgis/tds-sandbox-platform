# Shadow Mode Deployment Plan

## Goal
Deploy orchestration/policy/audit/metering services in shadow mode and mirror traffic from current control plane.

## Steps
1. Deploy domain services behind internal service mesh routes.
2. Mirror read/write traffic from control-plane APIs to shadow services.
3. Enable event bus mirrored publishing for task-state/policy-decision/audit-event/metering-event.
4. Compare response parity and event parity for 7 days.
5. Promote one tenant cohort to dual-write authoritative path.

## Exit Criteria
- Error rate delta < 0.5%
- P95 latency regression < 10%
- Event loss = 0 for mirrored streams
