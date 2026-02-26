## ADDED Requirements

### Requirement: Every Lifecycle Action Must Emit Traceable Audit Event
For each lifecycle action, the platform MUST emit an audit event containing run_id, sandbox_id, tenant_id, policy_version, and input_hash.

#### Scenario: Onboarding bind success
- **WHEN** onboarding bind completes
- **THEN** response MUST include audit_event_id and audit query MUST return matching event payload

### Requirement: UI Must Provide Unified Evidence Navigation
The frontend SHALL provide direct links from lifecycle cards to audit evidence and export receipts.

#### Scenario: User inspects failed export execution
- **WHEN** export execution fails in acceptance flow
- **THEN** UI MUST provide links to related audit events and retry receipt records
