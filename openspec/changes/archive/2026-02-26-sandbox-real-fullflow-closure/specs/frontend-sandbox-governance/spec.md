## ADDED Requirements

### Requirement: Governance Overview Must Show Fullflow Closure State
Governance overview SHALL display lifecycle closure state with stage completeness and blockers.

#### Scenario: Blocker exists in export stage
- **WHEN** export stage is blocked for a run
- **THEN** overview MUST show blocked stage and reason summary without requiring page navigation

### Requirement: Mock Data Views Must Be Replaced by Live Data Indicators
Pages that previously used static fixtures MUST indicate live API data freshness and request failures.

#### Scenario: Backend unavailable for governance panel
- **WHEN** live query fails
- **THEN** UI MUST show explicit degraded state and prevent misleading success indicators
