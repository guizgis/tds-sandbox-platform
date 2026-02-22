# Rollback Runbook

## Trigger Conditions
- Event bus dead-letter growth > 2% in 15 minutes
- Metering reconciliation mismatch > 1%
- Scheduler fairness violation above configured threshold

## Rollback Procedure
1. Disable domain-split routing and revert to legacy control plane writes.
2. Freeze metering aggregation version for affected billing period.
3. Disable agent degraded local-decision feature flag.
4. Reconcile pending backfill events with idempotency keys.
5. Publish incident timeline and corrective actions.
