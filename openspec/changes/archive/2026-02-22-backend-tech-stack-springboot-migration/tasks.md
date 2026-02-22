## 1. Java Backend Foundation

- [x] 1.1 Initialize `backend/` Maven project with Java 1.8 and Spring Boot 2.7.18 parent.
- [x] 1.2 Add baseline dependencies: web, validation, actuator, lombok, guava, hutool, httpclient.
- [x] 1.3 Configure standard packaging and startup entrypoint for Spring Boot application.

## 2. Configuration & Logging

- [x] 2.1 Create `application.yml` with shared defaults and service metadata.
- [x] 2.2 Create `application-dev.yml` profile overrides for local development.
- [x] 2.3 Add Logback configuration and verify structured startup/runtime logs.

## 3. Persistence Layer Migration

- [x] 3.1 Integrate MyBatis Plus and mapper scanning in Spring Boot context.
- [x] 3.2 Integrate Druid datasource pool for PostgreSQL primary datasource.
- [x] 3.3 Add optional MySQL and Oracle datasource configurations and startup guards.
- [x] 3.4 Migrate key control-plane tables and DAO access paths from Python persistence layer.

## 4. Security Stack Migration

- [x] 4.1 Integrate Apache Shiro and define filter chain for protected vs public endpoints.
- [x] 4.2 Implement JWT parsing/validation and subject binding in security context.
- [x] 4.3 Register Bouncy Castle provider and wire required cryptographic utilities.

## 5. API Layer Migration

- [x] 5.1 Port health/admin bootstrap endpoints to Spring MVC controllers.
- [x] 5.2 Port governance core APIs (policy/slo/metering/scheduler/audit) with contract parity.
- [x] 5.3 Preserve endpoint compatibility or add explicit versioned fallback for changed contracts.

## 6. Documentation & Contracts

- [x] 6.1 Integrate Knife4j and expose OpenAPI3 documentation endpoints.
- [x] 6.2 Annotate migrated APIs with request/response schema metadata.
- [x] 6.3 Add contract checks to detect drift between documented and actual responses.

## 7. Cutover Readiness

- [x] 7.1 Build parallel-run verification plan for Flask and Spring Boot backend outputs.
- [x] 7.2 Add smoke tests for authentication, policy flow, audit ingest, and metering endpoints.
- [x] 7.3 Document migration/cutover/rollback runbook for production transition.
