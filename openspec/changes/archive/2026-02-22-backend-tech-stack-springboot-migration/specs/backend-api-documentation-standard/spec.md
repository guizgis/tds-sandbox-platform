## ADDED Requirements

### Requirement: Knife4j OpenAPI3 Documentation Publication
The backend SHALL expose OpenAPI3 documentation through Knife4j for all public control-plane APIs.

#### Scenario: Documentation endpoint available
- **WHEN** the service starts in documentation-enabled mode
- **THEN** Knife4j UI and OpenAPI schema endpoints are reachable

#### Scenario: API contract remains discoverable
- **WHEN** a new controller endpoint is added
- **THEN** endpoint metadata appears in generated OpenAPI documentation with request/response schema
