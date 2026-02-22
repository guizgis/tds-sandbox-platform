## 1. Migration Governance Setup

- [x] 1.1 Build backend service inventory and assign P0/P1/P2 tier with owner and rationale.
- [x] 1.2 Define stage-gate checklist and acceptance thresholds for each tier.
- [x] 1.3 Publish governance decision log template and review cadence.

## 2. Contract & Cutover Pipeline

- [x] 2.1 Implement cross-stack contract diff job for critical endpoints.
- [x] 2.2 Implement rollback trigger checks (error rate, auth failures, audit continuity).
- [x] 2.3 Wire cutover approval gate to contract diff and trigger checks.

## 3. P0 Migration Execution

- [x] 3.1 Select first P0 control-plane domains and define migration backlog.
- [x] 3.2 Run dual-stack shadow traffic and parity verification for selected domains.
- [x] 3.3 Execute phased cutover with rollback drills and evidence capture.

## 4. P1/P2 Strategy Enforcement

- [x] 4.1 Create P1 migration roadmap with business-window alignment.
- [x] 4.2 Register P2 retained-Python services with SLA/owner/compatibility tests.
- [x] 4.3 Add quarterly review to re-evaluate P2 services for migration necessity.

## 5. Documentation & Ops Readiness

- [x] 5.1 Update runbooks for dual-stack operations and incident handling.
- [x] 5.2 Add dashboard views for migration gate status and runtime ownership.
- [x] 5.3 Finalize executive migration scorecard for go/no-go decisions.
