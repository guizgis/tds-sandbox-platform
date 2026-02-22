# Governance Revamp Migration Notes

## What Changed

- `/governance` now routes to `/governance/overview`.
- Legacy `/governance/console` redirects to `/governance/overview`.
- Governance page is split into domain routes:
  - `/governance/lifecycle`
  - `/governance/policy`
  - `/governance/slo`
  - `/governance/metering`
  - `/governance/scheduler`
  - `/governance/agent`

## Context Filters

- Global filters are persisted in local storage:
  - `tenant_id`
  - `sandbox_id`
  - `task_id`
- Storage key: `governance-context-v1`.

## Rollback

- Restore old `GovernanceConsole` route mapping to `/governance/*` if regressions are found.

## Operator Checklist

- Verify all domain routes load without blank page.
- Verify context filter updates persist after refresh.
- Verify each domain action returns result feedback and audit trace entry.
