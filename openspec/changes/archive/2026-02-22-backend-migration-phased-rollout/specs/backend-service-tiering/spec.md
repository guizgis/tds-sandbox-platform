## ADDED Requirements

### Requirement: P0 Services Must Migrate to Java First
P0 services SHALL migrate to Java runtime first and cannot be marked complete without production-like validation.

#### Scenario: P0 migration completion
- **WHEN** a P0 service passes contract, security, audit, and performance gates
- **THEN** the service is eligible for traffic cutover and Python counterpart deprecation planning

### Requirement: P2 Services May Remain Python with Guardrails
P2 services MAY remain on Python, but MUST comply with stable interface and operations guardrails.

#### Scenario: P2 service retained on Python
- **WHEN** a P2 service is marked retain-python
- **THEN** it MUST have owner, SLA class, and compatibility tests defined
