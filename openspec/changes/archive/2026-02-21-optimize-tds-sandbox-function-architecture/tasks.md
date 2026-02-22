## 1. Domain Services Foundation

- [x] 1.1 Define service boundaries and API contracts for orchestration, policy, audit, and metering
- [x] 1.2 Scaffold four domain services and shared auth/observability middleware
- [x] 1.3 Introduce event bus topics and schemas for task-state, policy-decision, audit-event, metering-event
- [x] 1.4 Implement idempotency key and ordering key conventions (`task_id` ordering) across producers/consumers
- [x] 1.5 Add integration tests for event retries, duplicate delivery, and dead-letter routing

## 2. Policy Simulation Capability

- [x] 2.1 Implement policy version lifecycle states (`Simulation`, `SimulationFailed`, `Enforced`)
- [x] 2.2 Build simulation runner for historical replay and sample traffic evaluation
- [x] 2.3 Implement configurable simulation gates (default: coverage >= 95%, false-block rate <= 1%)
- [x] 2.4 Implement simulation report generation (hit rate, reject rate, impacted jobs, gate result)
- [x] 2.5 Add approval gate to block promotion until simulation thresholds pass

## 3. Tenant SLO Governance Capability

- [x] 3.1 Implement tenant SLO configuration model and validation rules
- [x] 3.2 Implement SLO windows (5m/1h/24h) and default continuous-breach threshold (=3)
- [x] 3.3 Build SLO evaluator jobs for startup latency, success rate, and audit completeness
- [x] 3.4 Integrate alert pipeline for SLO breaches
- [x] 3.5 Implement automated governance actions (rate-limit, advisory scale-up, policy downgrade)

## 4. Quota and Metering Capability

- [x] 4.1 Implement append-only metering event writer across sandbox lifecycle and federated dispatch
- [x] 4.2 Enforce required metering fields (`event_id`, `schema_version`, `tenant_id`, `task_id`, `event_type`, `occurred_at`, `trace_id`)
- [x] 4.3 Implement `event_id` based deduplication and duplicate counters
- [x] 4.4 Build aggregation pipelines for quota usage and billing-ready statement views
- [x] 4.5 Implement `aggregation_version` in billing outputs and version-aware reconciliation

## 5. Tiered Scheduling Capability

- [x] 5.1 Extend scheduler data model with risk level, latency target, and runtime profile
- [x] 5.2 Implement warm pool allocator and cold pool fallback strategy
- [x] 5.3 Implement warm-hit P95 startup SLO tracking (default threshold: <= 30s)
- [x] 5.4 Implement constrained preemption with fairness defaults (daily preemption share <= 20%, minimum concurrent slot >= 1)
- [x] 5.5 Add performance and fairness tests for startup latency and preemption boundaries

## 6. Agent Policy Cache Resilience Capability

- [x] 6.1 Implement signed policy snapshot cache on edge agents with TTL enforcement
- [x] 6.2 Reject execution when snapshot signature is invalid or TTL expired
- [x] 6.3 Add degraded local-decision mode for control-plane outages with high-risk task deny rules
- [x] 6.4 Implement audit and decision event backfill after connectivity recovery
- [x] 6.5 Add security tests for signature verification, expiry behavior, and idempotent backfill

## 7. Migration and Rollout

- [x] 7.1 Deploy domain services in shadow mode and mirror traffic from current control plane
- [x] 7.2 Run tenant-by-tenant gray release for policy simulation, tiered scheduling, and agent resilience
- [x] 7.3 Execute rollback drills and document operational runbooks
- [x] 7.4 Complete acceptance review on SLO stability, metering consistency, audit integrity, and event idempotency
