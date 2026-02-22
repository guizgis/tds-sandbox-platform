# Backend Migration Cutover & Rollback Runbook

## Cutover Steps
1. Build and deploy Spring Boot backend jar from `backend/`.
2. Enable profile and datasource settings in `application-<env>.yml`.
3. Run smoke tests for `/health`, `/v1/admin/init-db`, governance endpoints.
4. Shift traffic gradually from Flask to Spring Boot via gateway weights.
5. Monitor error rate, latency, and auth failures for at least one release window.

## Rollback Steps
1. Set gateway weights back to Flask backend.
2. Disable Spring Boot backend route.
3. Preserve migration logs and request traces for root-cause analysis.
4. Re-run Flask smoke tests and confirm service stability.

## Evidence Required
- Parallel-run diff report
- Smoke test output
- Security regression checklist
