## ADDED Requirements

### Requirement: End-to-End Acceptance Run Orchestration
The control plane SHALL provide a single acceptance run abstraction that tracks stage status for environment creation, data onboarding, data development, and result export.

#### Scenario: Acceptance run reaches success
- **WHEN** all four stages complete without policy or runtime failure
- **THEN** the system marks the acceptance run status as `succeeded` and records start/end timestamps for each stage

#### Scenario: Acceptance run fails with stage-local reason
- **WHEN** any stage fails validation or execution
- **THEN** the system marks the acceptance run status as `failed` and stores a machine-readable failure reason bound to that stage

### Requirement: Acceptance Gate for Release Readiness
The platform SHALL expose acceptance gate criteria and block release-readiness state when required stage checks are not satisfied.

#### Scenario: Gate blocked by missing stage evidence
- **WHEN** a required stage does not provide completion evidence or audit linkage
- **THEN** the system reports gate status as `blocked` with unmet criteria details

#### Scenario: Gate opened after all criteria satisfied
- **WHEN** each required stage check and audit trace check is satisfied
- **THEN** the system reports gate status as `ready` and includes verification timestamp
