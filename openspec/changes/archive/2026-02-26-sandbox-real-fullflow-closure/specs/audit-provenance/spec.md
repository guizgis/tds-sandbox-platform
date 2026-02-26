## ADDED Requirements

### Requirement: Audit Queries Must Support Lifecycle Correlation Keys
Audit APIs SHALL support filtering by run_id and sandbox_id for end-to-end lifecycle trace retrieval.

#### Scenario: Query by run_id
- **WHEN** user queries audit trail with run_id
- **THEN** API MUST return ordered stage events for that run across onboarding, development, and export

### Requirement: Provenance Chain Must Include Export Outcome
Provenance records MUST include final export outcome and receipt linkage.

#### Scenario: Export completed
- **WHEN** export execution is successful
- **THEN** provenance lookup MUST include request_id, execution_receipt_id, and approver identity
