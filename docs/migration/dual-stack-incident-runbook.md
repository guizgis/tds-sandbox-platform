# Dual-Stack Operations & Incident Runbook

## Scope
Python + Java control-plane dual-stack period for governance APIs.

## Oncall Responsibilities
- Watch migration gate status every 15 minutes during cutover window.
- Acknowledge rollback trigger alerts within 5 minutes.

## Incident Handling
1. Confirm failing gate dimension (contract, error-rate, auth, audit).
2. Execute rollback command via cutover gate tool.
3. Freeze further traffic shift until decision log is updated.
4. Start RCA and assign action owner.

## Mandatory Alerts
- Error rate delta > 0.3%
- Auth failure delta > 0.2%
- Audit chain gap > 0
- Contract diff has unapproved breaking changes

## Recovery Criteria
- Trigger metrics return below thresholds for 60 continuous minutes.
- Gate report changes to `approved=true` in latest run.
