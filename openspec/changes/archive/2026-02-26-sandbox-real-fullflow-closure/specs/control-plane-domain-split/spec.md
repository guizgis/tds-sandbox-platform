## ADDED Requirements

### Requirement: Frontend Contract Across Orchestration and Audit Domains Must Be Versioned
Control-plane APIs consumed by frontend lifecycle pages MUST expose versioned response contracts for orchestration and audit domains.

#### Scenario: API contract change
- **WHEN** orchestration response introduces incompatible field changes
- **THEN** contract validation MUST fail in CI before frontend deployment

### Requirement: Domain Ownership Must Publish Endpoint Responsibility
Each lifecycle endpoint SHALL declare owning domain (orchestration, governance, audit, export) in API documentation metadata.

#### Scenario: Endpoint ownership check
- **WHEN** release checklist validates lifecycle endpoints
- **THEN** every endpoint used by frontend fullflow MUST have documented domain owner and fallback contact
