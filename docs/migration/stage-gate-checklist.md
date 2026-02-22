# Migration Stage-Gate Checklist

## Gate G0: Tiering Ready
- Every in-scope service has `tier`, `owner`, `runtime_current`, `runtime_target`.
- P0 services include explicit cutover week and rollback owner.
- Acceptance threshold: 100% metadata coverage.

## Gate G1: Contract Parity
- Dual-stack contract diff report exists for all critical endpoints.
- No unapproved breaking diff on status code, required fields, or error model.
- Acceptance threshold: breakings = 0, allowed warnings <= 3 (documented exceptions only).

## Gate G2: Runtime Safety
- Error rate delta (java vs python) <= 0.3% over shadow window.
- p95 latency regression <= 10%.
- Auth failure rate regression <= 0.2%.
- Audit continuity gap count = 0.

## Gate G3: Cutover Approval
- Rollback drill performed and passed in pre-prod.
- Incident commander and oncall roster confirmed.
- Cutover gate report marked `approved=true`.

## Gate G4: Post-Cutover Exit
- 24h stability window passed with no rollback trigger.
- Python route weight set to 0 for migrated P0 endpoints.
- Evidence package archived (contract diff, trigger report, decision log).
