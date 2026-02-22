## ADDED Requirements

### Requirement: Policy Decision Point (PDP)
The system SHALL provide a centralized PDP to evaluate sandbox requests against all applicable policies (delivery, usage, constraint).

#### Scenario: Successful policy evaluation
- **WHEN** a request is submitted with valid attributes
- **THEN** the PDP returns an "ALLOW" decision with associated obligations (e.g., masking)

### Requirement: Real-time Usage Enforcement
The system SHALL continuously monitor sandbox behavior and enforce usage policies such as algorithm authorization and egress control.

#### Scenario: Unauthorized algorithm detection
- **WHEN** an unapproved script hash is detected during RUN mode
- **THEN** the PEP SHALL immediately trigger a sandbox shutdown

### Requirement: Multi-dimensional Constraint Checking
The system SHALL validate constraints across time, subject, location, and purpose dimensions.

#### Scenario: Geographical boundary violation
- **WHEN** a sandbox access request originates from a non-whitelisted IP/Region
- **THEN** the system SHALL deny access immediately

### Requirement: Policy Versioning and Traceability
The system SHALL record the exact version of the policy applied to each sandbox instance.

#### Scenario: Audit policy lookup
- **WHEN** an auditor queries a completed sandbox
- **THEN** the system SHALL retrieve the specific policy version used at that time
