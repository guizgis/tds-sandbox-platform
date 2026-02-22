## ADDED Requirements

### Requirement: Environment Creation Isolation Acceptance Assertions
Environment creation SHALL pass runtime, network, and egress isolation assertions before being marked ready.

#### Scenario: Isolation assertions pass
- **WHEN** runtime class, namespace network policy, and egress control checks all pass
- **THEN** environment status transitions to `environment_ready` and assertion evidence is attached

#### Scenario: Isolation assertion fails
- **WHEN** any runtime/network/egress assertion fails during environment creation
- **THEN** environment creation is rejected and the acceptance run records the failed assertion identifier
