## 1. Backend Lifecycle & Contract Completion

- [x] 1.1 Add orchestrator APIs for sandbox create/list/terminate with persisted lifecycle status fields.
- [x] 1.2 Add dataset catalog query and onboarding precheck/bind contract fields required by frontend.
- [x] 1.3 Add export approval list/query APIs and include approval/execution receipt references in responses.
- [x] 1.4 Add audit query filters by `run_id` and `sandbox_id` with ordered stage event output.
- [x] 1.5 Add/extend backend contract tests for lifecycle, export, and audit correlation endpoints.

## 2. Frontend Data Source Unification

- [x] 2.1 Replace `sandboxStore` business state usage with runtime API integration in sandbox list/create pages.
- [x] 2.2 Replace `ResultApproval` mock list/actions with real export workflow API calls.
- [x] 2.3 Replace `AuditLog` mock table with live audit query integration and correlation filters.
- [x] 2.4 Add lifecycle closure summary cards and blocker details to governance overview page.

## 3. Fullflow Interaction Hardening

- [x] 3.1 Enforce backend state-machine precondition failures as blocked UI actions with actionable messages.
- [x] 3.2 Ensure all lifecycle actions surface `audit_event_id` and navigable evidence links.
- [x] 3.3 Add degraded-state handling for API failures across lifecycle/governance pages.

## 4. Validation & Delivery

- [x] 4.1 Add/update frontend tests for real lifecycle data rendering and blocker-state behavior.
- [x] 4.2 Execute backend unit/contract tests and frontend build/lint checks.
- [x] 4.3 Execute local API smoke + frontend dynamic verification for create→onboard→develop→export→audit trace flow.
- [x] 4.4 Update operational docs and smoke checklist to reflect non-mock fullflow acceptance path.
