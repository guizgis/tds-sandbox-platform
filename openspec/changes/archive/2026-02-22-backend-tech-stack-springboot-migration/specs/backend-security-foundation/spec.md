## ADDED Requirements

### Requirement: Shiro and JWT Authentication Baseline
The backend SHALL enforce API authentication and authorization through Apache Shiro with JWT token-based identity.

#### Scenario: Authenticated request accepted
- **WHEN** a request includes a valid JWT token mapped to an authorized subject
- **THEN** Shiro allows access to protected endpoints

#### Scenario: Missing or invalid token rejected
- **WHEN** a protected endpoint is called without a valid JWT token
- **THEN** the backend returns an authentication failure response and denies access

### Requirement: Bouncy Castle Crypto Provider Availability
The backend SHALL provide Bouncy Castle cryptographic provider support for security-sensitive operations.

#### Scenario: Crypto provider initialized
- **WHEN** the service initializes security components
- **THEN** Bouncy Castle provider is registered and available for configured algorithms
