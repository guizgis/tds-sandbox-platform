## ADDED Requirements

### Requirement: Audit Continuity from Onboarding to Export
Audit provenance SHALL maintain a continuous chain of events from data onboarding through development to result export.

#### Scenario: Continuous chain available
- **WHEN** a completed acceptance run is queried
- **THEN** the system returns ordered audit events covering onboarding, development, and export phases without missing chain links

#### Scenario: Chain break detection
- **WHEN** a required phase event is missing in the chain
- **THEN** the system flags provenance integrity as failed and marks acceptance gate as blocked

### Requirement: Mandatory Identity and Policy Fields in Audit
Each critical audit event SHALL include `tenant_id`, `sandbox_id`, `policy_version`, and `input_hash`.

#### Scenario: Event persisted with mandatory fields
- **WHEN** a critical onboarding/development/export event is emitted
- **THEN** persistence succeeds only if all mandatory identity and policy fields are present

#### Scenario: Event rejected when fields missing
- **WHEN** an event write request is missing any mandatory field
- **THEN** the system rejects persistence and returns missing-field diagnostics
