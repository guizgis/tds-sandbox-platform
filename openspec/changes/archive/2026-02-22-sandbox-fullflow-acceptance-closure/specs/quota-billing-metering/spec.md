## ADDED Requirements

### Requirement: Full-Flow Metering Coverage
Quota and metering SHALL include counters for data onboarding operations, development execution units, and result export operations.

#### Scenario: Counters updated across stages
- **WHEN** a full flow run completes onboarding, development, and export actions
- **THEN** metering records stage-specific usage counters under the same tenant and sandbox identifiers

#### Scenario: Metering write failure visibility
- **WHEN** a stage action succeeds but metering write fails
- **THEN** the system emits a warning state and records reconciliation-needed status for billing

### Requirement: Export Reconciliation Trace
Billing reconciliation SHALL link export-related costs to export approval and execution receipts.

#### Scenario: Reconciliation query returns export trace
- **WHEN** finance queries usage by sandbox and time range
- **THEN** export metering entries include approval reference and execution receipt identifiers
