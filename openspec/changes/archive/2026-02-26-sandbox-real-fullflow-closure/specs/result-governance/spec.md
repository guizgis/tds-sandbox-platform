## ADDED Requirements

### Requirement: Result Approval Page Must Use Real Export Workflow Data
Result governance page SHALL read pending approvals and approval status from control-plane export workflow APIs.

#### Scenario: Open result governance list
- **WHEN** page loads
- **THEN** frontend MUST request pending export approvals and render authoritative statuses

### Requirement: Approval Actions Must Persist Receipt and Audit References
Approval and rejection actions MUST persist receipt identifiers and associated audit references.

#### Scenario: Approver approves export
- **WHEN** approval action succeeds
- **THEN** response MUST include approval_ref, execution_receipt_id (if available), and audit_event_id for traceability
