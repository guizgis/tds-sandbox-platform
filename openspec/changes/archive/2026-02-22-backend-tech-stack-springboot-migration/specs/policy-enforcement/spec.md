## MODIFIED Requirements

### Requirement: Policy Enforcement APIs Require Authenticated Access Chain
Policy-related APIs SHALL be protected by Shiro + JWT authentication before policy evaluation logic executes.

#### Scenario: Authorized policy request
- **WHEN** a caller with valid JWT and required permission invokes a policy endpoint
- **THEN** policy evaluation proceeds and returns a decision result

#### Scenario: Unauthorized policy request blocked
- **WHEN** a caller lacks valid authentication or required permission
- **THEN** the API rejects the request before policy evaluation and returns an authorization error
