# Backend Parallel-Run Verification Plan

## Scope
- Flask control-plane API (`services/control_plane_api.py`)
- Spring Boot control-plane API (`backend/`)

## Method
1. Deploy dual-stack in same environment with different ports.
2. Replay identical request sets to both stacks for health/admin/policy/slo/metering/scheduler/audit endpoints.
3. Compare response shape, status code, and key fields.
4. Record divergences and classify: expected (documented) vs regression.

## Pass Criteria
- No unexpected path/status regressions on critical endpoints.
- Authentication behavior matches migration contract.
- Audit/metering persistence paths return compatible success/failure semantics.

## Rollback Trigger
- Any P0 endpoint mismatch with no immediate mitigation.
- Authentication false-allow or false-deny in production scenarios.
