## ADDED Requirements

### Requirement: Domain Runtime Ownership Must Be Explicit During Migration
Each control-plane domain SHALL declare current runtime owner (Java or Python) and target runtime state.

#### Scenario: Domain ownership ambiguity
- **WHEN** a domain endpoint has no declared runtime owner
- **THEN** release readiness MUST fail for that domain until ownership metadata is added
