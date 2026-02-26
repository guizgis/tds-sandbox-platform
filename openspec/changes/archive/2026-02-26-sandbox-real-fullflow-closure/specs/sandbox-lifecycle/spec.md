## ADDED Requirements

### Requirement: Sandbox List Must Reflect Real Runtime Inventory
Sandbox list views SHALL be sourced from control-plane runtime inventory APIs.

#### Scenario: Load sandbox list
- **WHEN** user opens sandbox management page
- **THEN** frontend MUST render records returned by runtime inventory endpoint with backend statuses

### Requirement: Sandbox Creation Must Return Persisted Runtime Identity
Sandbox creation SHALL return persisted runtime identity fields required for downstream lifecycle actions.

#### Scenario: Create returns runtime identifiers
- **WHEN** sandbox is created successfully
- **THEN** response MUST include sandbox_id, tenant_id, current_stage, and status
