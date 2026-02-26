# Governance Frontend Smoke Checklist

## Routing

- [ ] `/governance` redirects to `/governance/overview`
- [ ] `/governance/console` redirects to `/governance/overview`
- [ ] All domain pages are reachable from segmented navigation

## Context Persistence

- [ ] Update `tenant_id`, refresh page, value persists
- [ ] Update `sandbox_id`, switch domain page, value persists
- [ ] Update `task_id`, switch domain page, value persists

## Critical Workflows

- [ ] Sandbox lifecycle runtime: create sandbox -> list reflects backend `sandbox_id/status` -> terminate updates status
- [ ] Dataset onboarding runtime: dataset list comes from `/v1/datasets` and bind uses selected `dataset_id`
- [ ] Full-flow acceptance: create run -> onboarding precheck/bind -> development complete -> export request/approve/execute -> gate ready
- [ ] Result approval page uses `/v1/exports/requests` live data and can approve/reject
- [ ] Audit log page uses `/v1/audit/events` live query by `tenant_id/sandbox_id/run_id`
- [ ] Policy simulation: create + approve + result feedback visible
- [ ] SLO: save + evaluate + action message visible
- [ ] Metering: ingest + quota + billing drill-down visible
- [ ] Scheduler: allocate + preempt + fairness diagnostics visible
- [ ] Agent: snapshot + heartbeat + backfill + state visible
- [ ] Lifecycle: state timeline + remediation hint visible

## Audit And Feedback

- [ ] Each domain has at least one audit trace link
- [ ] Action result panel shows status, timestamp, retry when applicable

## Responsive

- [ ] Desktop: multi-panel cards render without overflow
- [ ] Mobile: controls remain reachable and readable
