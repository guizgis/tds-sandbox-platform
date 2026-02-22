## ADDED Requirements

### Requirement: Primary and Optional Multi-Database Connectivity
The backend SHALL support PostgreSQL as the primary business database and provide configurable MySQL and Oracle datasource support.

#### Scenario: PostgreSQL primary datasource enabled
- **WHEN** default configuration is used
- **THEN** business repositories connect to PostgreSQL successfully

#### Scenario: Optional datasource activation
- **WHEN** MySQL or Oracle datasource configuration is enabled for a profile
- **THEN** the service initializes the corresponding datasource without impacting PostgreSQL primary access

### Requirement: Druid Connection Pooling Standard
The backend SHALL use Alibaba Druid as the datasource connection pool implementation.

#### Scenario: Druid metrics and limits applied
- **WHEN** datasource configuration defines pool limits
- **THEN** Druid enforces the configured connection limits and lifecycle settings
