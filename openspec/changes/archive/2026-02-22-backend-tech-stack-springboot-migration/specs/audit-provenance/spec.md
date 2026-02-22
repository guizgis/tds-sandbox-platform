## MODIFIED Requirements

### Requirement: Audit Event Persistence Consistency Under New Backend Stack
Audit event ingestion SHALL preserve provenance fields and write consistency when served by Spring Boot + MyBatis Plus persistence layer.

#### Scenario: Provenance fields persisted
- **WHEN** an audit event containing required provenance fields is submitted
- **THEN** the backend persists the event with unchanged provenance field semantics

#### Scenario: Invalid audit payload rejected consistently
- **WHEN** a required provenance field is missing
- **THEN** the backend rejects the event with a deterministic validation error model equivalent to the documented contract
