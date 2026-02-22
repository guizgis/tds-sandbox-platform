## ADDED Requirements

### Requirement: Lifecycle Stage State Machine for Full Flow
The sandbox lifecycle capability SHALL model deterministic stage transitions across `environment_ready`, `data_onboarded`, `development_completed`, and `export_completed`.

#### Scenario: Valid transition sequence
- **WHEN** stages are completed in the required order
- **THEN** the system accepts each transition and updates current lifecycle stage accordingly

#### Scenario: Invalid out-of-order transition rejected
- **WHEN** a request attempts to mark `export_completed` before `development_completed`
- **THEN** the system rejects the transition with an explicit dependency violation error

### Requirement: Failure Branch Visibility
The lifecycle capability SHALL expose recoverable and terminal failure branches with retry eligibility metadata.

#### Scenario: Recoverable failure shows retry path
- **WHEN** a transient failure occurs during data onboarding or export execution
- **THEN** the stage state is marked recoverable and includes retry eligibility and next action hints

#### Scenario: Terminal failure blocks downstream stages
- **WHEN** a terminal policy violation occurs
- **THEN** the lifecycle marks downstream stages as blocked until operator intervention
