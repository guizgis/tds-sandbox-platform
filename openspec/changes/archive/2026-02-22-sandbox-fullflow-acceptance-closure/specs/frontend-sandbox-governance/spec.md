## ADDED Requirements

### Requirement: Full-Flow Acceptance Workspace
The frontend governance module SHALL provide a unified acceptance workspace that shows the four-stage flow status and gate state.

#### Scenario: Operator views end-to-end status
- **WHEN** an operator opens the acceptance workspace for a sandbox
- **THEN** the page displays environment, onboarding, development, and export stage states with current gate status

#### Scenario: Stage block reason visible
- **WHEN** any stage is blocked or failed
- **THEN** the workspace highlights the stage and shows actionable failure reason text

### Requirement: Operate-and-Trace Interaction Loop
The workspace SHALL support stage actions and immediate audit trace navigation in one interaction loop.

#### Scenario: Action result and audit link returned
- **WHEN** a user triggers onboarding precheck, export approval, or export retry action from the workspace
- **THEN** the UI shows action outcome and provides direct link(s) to corresponding audit events

#### Scenario: Gate refresh after action
- **WHEN** a stage action completes
- **THEN** the UI refreshes stage and gate status without full page navigation
