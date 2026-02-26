## Purpose
Define requirements for secret management.

## Requirements
### Requirement: Just-in-Time Secret Injection
The system SHALL inject temporary, task-specific secrets into the sandbox environment at runtime without exposing raw credentials to the user.

#### Scenario: Secret mounting
- **WHEN** a sandbox enters the PROVISIONING state
- **THEN** the Secret Manager SHALL mount a temporary token to `/var/run/secrets/tds/token`

### Requirement: Automatic Secret Revocation
All secrets and credentials issued for a sandbox instance SHALL be revoked immediately upon task completion or termination.

#### Scenario: Token invalidation
- **WHEN** a sandbox is terminated
- **THEN** the associated API tokens and DB credentials MUST be invalidated in the IAM/Vault system

### Requirement: Zero-Knowledge Developer Access
The system SHALL ensure that developers cannot retrieve or view the plaintext underlying long-term database credentials.

#### Scenario: Masked environment variables
- **WHEN** a user inspects environment variables in a DEV sandbox
- **THEN** no raw passwords SHALL be visible; only paths to secret tokens are permitted
