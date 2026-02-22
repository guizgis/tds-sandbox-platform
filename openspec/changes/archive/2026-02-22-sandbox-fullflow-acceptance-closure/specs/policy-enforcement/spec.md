## ADDED Requirements

### Requirement: Policy Traceability in Onboarding and Export
Policy enforcement SHALL require `policy_version` and `input_hash` on data onboarding and result export decision paths.

#### Scenario: Traceability fields present
- **WHEN** onboarding or export request includes valid `policy_version` and `input_hash`
- **THEN** policy evaluation proceeds and the values are persisted in related audit events

#### Scenario: Traceability fields missing
- **WHEN** onboarding or export request omits either `policy_version` or `input_hash`
- **THEN** the system rejects the request with a policy traceability validation error

### Requirement: Policy Decision Replay Compatibility
The system SHALL support replaying historical policy decisions using stored policy trace fields.

#### Scenario: Replay uses stored trace tuple
- **WHEN** an operator requests policy decision replay for a completed onboarding or export event
- **THEN** the system loads the original `policy_version` and `input_hash` tuple and returns replay result with match status
