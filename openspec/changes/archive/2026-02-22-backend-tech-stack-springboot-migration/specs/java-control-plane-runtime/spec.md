## ADDED Requirements

### Requirement: Java Spring Boot Runtime Baseline
The control-plane backend SHALL run on Java 1.8 and Spring Boot 2.7.18 with Maven as the build system.

#### Scenario: Build and startup baseline
- **WHEN** the backend project is built with Maven on Java 1.8
- **THEN** a runnable Spring Boot artifact is produced and starts successfully with expected health endpoint availability

#### Scenario: Runtime version constraint enforced
- **WHEN** the service is started with a non-Java-1.8 runtime
- **THEN** startup validation fails with an explicit runtime-version incompatibility error

### Requirement: Standardized Application Configuration Layout
The backend SHALL provide environment-specific YAML configuration files including `application.yml` and at least one profile file such as `application-dev.yml`.

#### Scenario: Profile override applied
- **WHEN** the service is started with the `dev` profile
- **THEN** profile-scoped datasource and logging overrides are applied on top of base configuration
