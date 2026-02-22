## 1. Governance IA Refactor

- [x] 1.1 Create `/governance` workspace shell with overview + domain navigation structure
- [x] 1.2 Split current monolithic governance page into domain modules (policy, slo, metering, scheduler, agent, lifecycle)
- [x] 1.3 Add route-level backward-compatible redirect from old governance entry points

## 2. Unified State And API Adaptation

- [x] 2.1 Implement shared governance status dictionary (health/risk/action/data freshness)
- [x] 2.2 Add centralized API adapter layer for data normalization and error semantics
- [x] 2.3 Implement global context filters (`tenant_id`, `sandbox_id`, `task_id`) with cross-page persistence

## 3. Domain UX Completion

- [x] 3.1 Implement policy simulation workflow UI with report clarity, threshold display, and approval feedback
- [x] 3.2 Implement SLO governance UI with 5m/1h/24h views and action tracking
- [x] 3.3 Implement metering/billing drill-down UI with `aggregation_version` visibility
- [x] 3.4 Implement scheduler observability UI for warm-hit and fairness diagnostics
- [x] 3.5 Implement agent resilience UI for degraded mode and backfill traceability
- [x] 3.6 Implement lifecycle visualization with abnormal branch reason and remediation hints

## 4. Action Feedback And Audit Trace

- [x] 4.1 Build standard command panel component for governance actions
- [x] 4.2 Add post-action result panel with status, timestamp, and retry affordance
- [x] 4.3 Add audit-trace links for critical operations across all domain pages

## 5. Responsive And Accessibility

- [x] 5.1 Implement desktop multi-panel layout for overview and domain dashboards
- [x] 5.2 Implement mobile-first condensed task flow preserving core actions
- [x] 5.3 Verify keyboard access, semantic labels, and alert readability for operational states

## 6. Validation And Rollout

- [x] 6.1 Add unit/integration tests for context persistence and normalized state rendering
- [x] 6.2 Add UI tests for critical governance workflows and error handling paths
- [x] 6.3 Execute frontend smoke checklist and document migration notes for operators
