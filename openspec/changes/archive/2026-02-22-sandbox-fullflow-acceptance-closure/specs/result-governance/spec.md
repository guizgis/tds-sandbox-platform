## ADDED Requirements

### Requirement: Export Request Approval Workflow
Result governance SHALL enforce an approval workflow before export execution.

#### Scenario: Approved request can execute
- **WHEN** an export request has a valid approval record
- **THEN** the system allows export execution and binds execution to the approval reference

#### Scenario: Unapproved request blocked
- **WHEN** an export execution is attempted without approval
- **THEN** the system denies execution with an approval-required error

### Requirement: Export Execution Receipt, Idempotency, and Retry
Result governance SHALL produce execution receipts, support idempotent retries with request keys, and bound retry attempts.

#### Scenario: Idempotent retry returns same result
- **WHEN** the same export request key is submitted again after a successful execution
- **THEN** the system returns the existing receipt instead of creating a duplicate export job

#### Scenario: Failed execution retried within limit
- **WHEN** an export execution fails due to a transient error and retry count is below configured limit
- **THEN** the system schedules a retry and appends retry attempt metadata to the receipt trail

#### Scenario: Retry limit exceeded
- **WHEN** retry attempts exceed configured maximum
- **THEN** the system marks export status as terminal failure and requires manual intervention
