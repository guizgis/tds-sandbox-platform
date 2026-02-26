## ADDED Requirements

### Requirement: Frontend Lifecycle Actions Must Use Runtime APIs
The frontend SHALL invoke control-plane runtime APIs for sandbox create, terminate, and status refresh instead of local-only state mutation.

#### Scenario: Create sandbox from UI
- **WHEN** user submits sandbox creation form
- **THEN** frontend MUST call backend create endpoint and render returned sandbox_id and runtime status

#### Scenario: Terminate sandbox from list
- **WHEN** user clicks terminate on a running sandbox
- **THEN** frontend MUST call backend terminate endpoint and update row state from API response

### Requirement: Lifecycle Stage Progression Must Enforce Backend State Machine
The system MUST block stage progression when backend lifecycle state preconditions are not met.

#### Scenario: Development completion requested before onboarding
- **WHEN** frontend sends complete-development action while data onboarding stage is not successful
- **THEN** backend MUST reject the request and frontend MUST show blocked reason
