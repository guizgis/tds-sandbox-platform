# Tenant-by-Tenant Gray Release Plan

## Scope
- policy-simulation
- tiered-scheduling
- agent-policy-cache-resilience

## Cohorts
1. Canary tenants (5%)
2. Standard tenants (30%)
3. Remaining tenants (65%)

## Controls
- Feature flags per capability and tenant
- Automated rollback if SLO violations exceed threshold 3 in 1h window
- Daily review of fairness, warm-hit P95, and simulation gate pass rates
