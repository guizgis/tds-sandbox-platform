## ADDED Requirements

### Requirement: Sandbox Lifecycle State Machine
The system SHALL manage the complete lifecycle of a sandbox using a strictly defined state machine: PRE-FLIGHT → PROVISIONING → RUNNING → SUBMITTED → EXPORTING → TERMINATED.

#### Scenario: Normal lifecycle flow
- **WHEN** a user requests a new sandbox and all policies are validated
- **THEN** the sandbox transitions through PROVISIONING to RUNNING status

#### Scenario: Abnormal termination
- **WHEN** a sandbox fails during execution or violates a policy
- **THEN** the system SHALL immediately transition to TERMINATED and trigger secure cleanup

### Requirement: Pre-flight Policy Validation
Before any resources are provisioned, the system SHALL validate the sandbox request against delivery, usage, and constraint policies.

#### Scenario: Validation success
- **WHEN** a request meets all policy criteria (time, subject, artifact hash)
- **THEN** the system moves the sandbox to PROVISIONING state

#### Scenario: Validation failure
- **WHEN** a request uses an unauthorized algorithm or expired dataset
- **THEN** the system SHALL reject the request with a detailed error message

### Requirement: Secure Resource Provisioning
During the PROVISIONING phase, the system SHALL ensure data preprocessing (masking/sampling) and secret injection are completed before the container starts.

#### Scenario: Data preprocessing injection
- **WHEN** a delivery policy requires data masking
- **THEN** the system SHALL prepare the masked data instance and mount it to the sandbox before execution starts

### Requirement: Automatic TTL Enforcement
The system SHALL monitor the sandbox's remaining time and execute mandatory termination when the TTL (Time To Live) expires.

#### Scenario: TTL expiry trigger
- **WHEN** the current time reaches the `end` constraint of the sandbox policy
- **THEN** the system SHALL forcefully terminate the sandbox pod and revoke all associated credentials

### Requirement: Secure Erasure on Termination
Upon transitioning to the TERMINATED state, the system SHALL perform a secure erasure of all temporary volumes and derived data associated with the sandbox.

#### Scenario: Cleanup verification
- **WHEN** a sandbox is terminated
- **THEN** all associated K8s resources (Pods, Secrets, PVs) are deleted and temporary disk space is cleared using secure protocols
