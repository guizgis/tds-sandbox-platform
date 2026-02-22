## ADDED Requirements

### Requirement: Kernel-level Container Isolation
The system SHALL use strong isolation runtimes such as Kata Containers or gVisor for all sandbox instances.

#### Scenario: Runtime verification
- **WHEN** a sandbox Pod is scheduled
- **THEN** it MUST use the `tds-secure-runtime` runtimeClass (Kata/gVisor)

### Requirement: Zero-Trust Network Policy
The system SHALL implement a default "Deny-All" network policy for all sandbox namespaces.

#### Scenario: Blocked internet access
- **WHEN** a process inside the sandbox attempts to ping an external domain
- **THEN** the NetworkPolicy SHALL drop the traffic

### Requirement: Managed Egress Proxy
All outbound traffic from the sandbox SHALL be routed through a managed egress proxy for L7 filtering.

#### Scenario: Allowed domain access
- **WHEN** a sandbox attempts to pull a package from a whitelisted private repository
- **THEN** the Egress Proxy SHALL permit the request based on the Host header

### Requirement: Secure Volume Erasure
Temporary volumes and derived data zones SHALL be erased using secure protocols upon sandbox termination.

#### Scenario: Disk cleanup
- **WHEN** a sandbox is terminated
- **THEN** the underlying storage blocks MUST be overwritten before being released back to the pool
