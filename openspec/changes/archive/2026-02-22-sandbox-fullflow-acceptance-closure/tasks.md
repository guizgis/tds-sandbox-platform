## 1. Acceptance Core Model & API

- [x] 1.1 Add `acceptance_run` data model and persistence schema for stage statuses, timestamps, failure reasons, and gate status.
- [x] 1.2 Implement control plane APIs for creating/querying acceptance runs and evaluating gate readiness.
- [x] 1.3 Add API contract validation and error model for stage transition dependency violations.

## 2. Data Onboarding Flow Closure

- [x] 2.1 Implement onboarding precheck API for dataset binding existence and tenant ownership validation.
- [x] 2.2 Implement onboarding bind execution with explicit success/failure result payloads.
- [x] 2.3 Emit onboarding audit events and link them to acceptance run stage updates.

## 3. Result Export Governance Closure

- [x] 3.1 Implement export request and approval APIs with approval reference binding.
- [x] 3.2 Implement export execution with idempotency key semantics and duplicate-request replay behavior.
- [x] 3.3 Implement bounded retry handling, terminal failure state, and execution receipt persistence.

## 4. Policy Traceability & Audit Integrity

- [x] 4.1 Enforce mandatory `policy_version` and `input_hash` fields on onboarding/export policy decision paths.
- [x] 4.2 Enforce mandatory `tenant_id`, `sandbox_id`, `policy_version`, `input_hash` for critical audit events.
- [x] 4.3 Implement policy decision replay endpoint using stored trace tuple and return match/mismatch outcome.

## 5. Lifecycle & Isolation Assertions

- [x] 5.1 Extend lifecycle state machine to enforce ordered transitions across four full-flow stages.
- [x] 5.2 Add recoverable vs terminal failure branch metadata and downstream block behavior.
- [x] 5.3 Add environment-ready assertions for runtime, network, and egress isolation with evidence recording.

## 6. Metering & Reconciliation

- [x] 6.1 Add stage-level metering writes for onboarding, development, and export actions.
- [x] 6.2 Add reconciliation-needed marker when metering write fails after action success.
- [x] 6.3 Expose reconciliation query fields linking export usage to approval and execution receipt IDs.

## 7. Frontend Acceptance Workspace

- [x] 7.1 Build/extend governance acceptance workspace showing four-stage status and gate outcome.
- [x] 7.2 Implement stage action handlers (precheck, approval, retry) with inline operation feedback.
- [x] 7.3 Add direct audit-trace navigation and post-action status refresh without full-page reload.

## 8. Verification & Rollout Readiness

- [x] 8.1 Add backend API smoke tests covering success/failure branches for onboarding and export.
- [x] 8.2 Add frontend dynamic smoke checks for full-flow operation and audit-link loop.
- [x] 8.3 Update rollout acceptance checklist with gate criteria and archive-readiness evidence requirements.
